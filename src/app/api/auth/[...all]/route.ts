import { getAuth } from "@/lib/auth/server";
import { toNextJsHandler } from "better-auth/next-js";

export function GET(request: Request) {
  return toNextJsHandler(getAuth()).GET(request);
}

export function POST(request: Request) {
  return toNextJsHandler(getAuth()).POST(request);
}
