import { expect, it } from "vitest";
import { pickLang } from "./strings";

it("follows the device, respects a saved choice and falls back to English", () => {
  expect(pickLang(null, ["es-MX", "en"])).toBe("es");
  expect(pickLang(null, ["en-GB", "es"])).toBe("en");
  expect(pickLang(null, ["fr-FR", "es-ES"])).toBe("es");
  expect(pickLang(null, ["fr-FR"])).toBe("en");
  expect(pickLang("en", ["es-ES"])).toBe("en");
});
