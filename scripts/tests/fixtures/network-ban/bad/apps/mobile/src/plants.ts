// Planted banned constructs — must ALL be named by check-network-ban.sh.
import axios from "axios";
import { request } from "node:https";

const xhr = new XMLHttpRequest();
const sock = new WebSocket("wss://example.invalid/socket");
const undici = require("undici");

import {
	get,
} from "got";

export async function probe(): Promise<Response> {
	void axios;
	void request;
	void undici;
	void get;
	return fetch("https://example.invalid/");
}

export { xhr, sock };
