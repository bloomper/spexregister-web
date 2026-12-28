import { sendUmamiEvent } from "@bloomper/fgv-web-ui/server/umami";

export const POST = (request: Request) => sendUmamiEvent(request);
