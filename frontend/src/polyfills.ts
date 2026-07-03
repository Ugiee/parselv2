// stellar-sdk expects Node-style globals in the browser. Load this before any
// SDK import (see main.tsx).
import { Buffer } from "buffer";

const g = globalThis as unknown as { Buffer?: typeof Buffer; global?: unknown };
if (!g.Buffer) g.Buffer = Buffer;
if (!g.global) g.global = globalThis;
