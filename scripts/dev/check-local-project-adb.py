#!/usr/bin/env python3
"""Verify the exact Project 015 AVD through Maestro's local ADB endpoint."""

from __future__ import annotations

import argparse
import socket
import sys

# Per-socket budget for one raw-ADB roundtrip. 2 s was measured failing on a
# contended Windows host bridge (2026-09-27 diagnostic session: raw-socket
# shell roundtrips 2.4–7.7 s while the multiplexed adb client answered in
# 0.04 s), turning dynamic placement into a named-red flake. 8 s keeps the
# identical protocol and ownership checks; it only extends patience.
SOCKET_TIMEOUT_S = 8.0


def receive_exact(channel: socket.socket, size: int) -> bytes:
    chunks: list[bytes] = []
    remaining = size
    while remaining:
        chunk = channel.recv(remaining)
        if not chunk:
            raise ConnectionError("ADB server closed the ownership probe")
        chunks.append(chunk)
        remaining -= len(chunk)
    return b"".join(chunks)


def send_request(channel: socket.socket, request: str) -> None:
    payload = request.encode()
    channel.sendall(f"{len(payload):04x}".encode() + payload)
    if receive_exact(channel, 4) != b"OKAY":
        raise ConnectionError(f"ADB server rejected {request!r}")


def read_length_payload(channel: socket.socket) -> str:
    size = int(receive_exact(channel, 4), 16)
    return receive_exact(channel, size).decode("utf-8", "replace")


def read_to_close(channel: socket.socket) -> str:
    chunks: list[bytes] = []
    while True:
        chunk = channel.recv(4096)
        if not chunk:
            return b"".join(chunks).decode("utf-8", "replace")
        chunks.append(chunk)


def list_ready_serials(host: str, port: int) -> list[str]:
    with socket.create_connection((host, port), timeout=SOCKET_TIMEOUT_S) as channel:
        send_request(channel, "host:devices-l")
        devices = read_length_payload(channel)
    serials = []
    for line in devices.splitlines():
        fields = line.split()
        if len(fields) >= 2 and fields[1] == "device":
            serials.append(fields[0])
    return serials


def read_avd(host: str, port: int, serial: str) -> str:
    with socket.create_connection((host, port), timeout=SOCKET_TIMEOUT_S) as channel:
        send_request(channel, f"host:transport:{serial}")
        send_request(channel, "shell:getprop ro.boot.qemu.avd_name")
        return read_to_close(channel).strip().replace("\r", "")


def verify(host: str, port: int, serial: str, expected_avd: str) -> None:
    if serial not in list_ready_serials(host, port):
        raise ConnectionError(f"{serial} is absent or not ready")
    actual_avd = read_avd(host, port, serial)
    if actual_avd != expected_avd:
        raise ConnectionError(
            f"{serial} reports AVD {actual_avd or 'unknown'!r}; expected {expected_avd!r}"
        )


def resolve(host: str, port: int, expected_avd: str) -> str:
    observed = []
    matches = []
    for serial in list_ready_serials(host, port):
        actual_avd = read_avd(host, port, serial)
        observed.append(f"{serial} reports AVD {actual_avd or 'unknown'!r}")
        if actual_avd == expected_avd:
            matches.append(serial)
    if not matches:
        detail = "; ".join(observed) if observed else "no emulator is ready"
        raise ConnectionError(
            f"no emulator placement resolves for {expected_avd!r} ({detail})"
        )
    if len(matches) > 1:
        raise ConnectionError(
            f"ambiguous emulator placement for {expected_avd!r}: {', '.join(matches)}"
        )
    return matches[0]


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--host", default="127.0.0.1")
    parser.add_argument("--port", type=int, default=5037)
    parser.add_argument("--resolve", metavar="AVD")
    parser.add_argument("--serial", default="emulator-5554")
    parser.add_argument("--avd", default="Pixel_9_Pro_XL_015")
    args = parser.parse_args()
    try:
        if args.resolve is not None:
            print(resolve(args.host, args.port, args.resolve))
        else:
            verify(args.host, args.port, args.serial, args.avd)
    except (ConnectionError, OSError, ValueError) as error:
        print(f"local Maestro ADB ownership check failed: {error}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
