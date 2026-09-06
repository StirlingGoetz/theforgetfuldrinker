#!/usr/bin/env python3
"""Verify the exact Project 015 AVD through Maestro's local ADB endpoint."""

from __future__ import annotations

import argparse
import socket
import sys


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


def verify(host: str, port: int, serial: str, expected_avd: str) -> None:
    with socket.create_connection((host, port), timeout=2) as channel:
        send_request(channel, "host:devices-l")
        devices = read_length_payload(channel)
    if not any(line.split()[:2] == [serial, "device"] for line in devices.splitlines()):
        raise ConnectionError(f"{serial} is absent or not ready")

    with socket.create_connection((host, port), timeout=2) as channel:
        send_request(channel, f"host:transport:{serial}")
        send_request(channel, "shell:getprop ro.boot.qemu.avd_name")
        actual_avd = read_to_close(channel).strip().replace("\r", "")
    if actual_avd != expected_avd:
        raise ConnectionError(
            f"{serial} reports AVD {actual_avd or 'unknown'!r}; expected {expected_avd!r}"
        )


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--host", default="127.0.0.1")
    parser.add_argument("--port", type=int, default=5037)
    parser.add_argument("--serial", default="emulator-5554")
    parser.add_argument("--avd", default="Pixel_9_Pro_XL_015")
    args = parser.parse_args()
    try:
        verify(args.host, args.port, args.serial, args.avd)
    except (ConnectionError, OSError, ValueError) as error:
        print(f"local Maestro ADB ownership check failed: {error}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
