import { expect, test } from "bun:test";

import { whatsappNumber } from "./receipt";

test("Ghana phone numbers are turned into WhatsApp numbers", () => {
  expect(whatsappNumber("0244 123 456")).toBe("233244123456");
  expect(whatsappNumber("+233 24 412 3456")).toBe("233244123456");
});
