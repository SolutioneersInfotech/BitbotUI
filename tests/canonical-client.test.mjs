import assert from "node:assert/strict";
import test from "node:test";
import {createCanonicalClient, contractDigest} from "../client/src/api/canonical.generated.ts";
import {readFileSync} from "node:fs";
test("client pin and explicitly injected transport", () => {
    const pin=JSON.parse(readFileSync(new URL("../contract-lock.json",import.meta.url)));
    assert.equal(contractDigest,pin.digest);
    assert.throws(()=>createCanonicalClient(undefined),/Explicit transport/);
    let calls=0;
    createCanonicalClient(async()=>{ calls++; throw new Error("unexpected transport"); });
    assert.equal(calls,0);
});
