import test from "node:test";
import assert from "node:assert/strict";
import {randomUUID} from "node:crypto";
import {createCanonicalClient} from "../client/src/api/canonical.generated.ts";
import {demoApi} from "../client/src/session/demo-api.ts";

test("demo mutation keeps the expected revision, key and CSRF and validates the scoped receipt",async()=>{
    const tenantId=randomUUID(),accountId=randomUUID(),botId=randomUUID(),key=randomUUID(),operationId=randomUUID();
    const scope={tenantId,accountId,mode:"PAPER"};
    const time=new Date().toISOString();
    let resultScope=scope,requests=0;
    const client=createCanonicalClient(async request=>{
        requests++;
        assert.equal(new URL(request.url).pathname,`/api/v1/modes/PAPER/accounts/${accountId}/bots/${botId}/lifecycle`);
        assert.equal(request.headers.get("idempotency-key"),key);
        assert.equal(request.headers.get("if-match"),'"7"');
        assert.equal(request.headers.get("x-csrf-token"),"test-proof");
        assert.deepEqual(await request.json(),{desired:"paused"});
        return Response.json({operationId,tenantId:resultScope.tenantId,scope:resultScope,state:"succeeded",
            command:"setBotState",submittedAt:time,updatedAt:time,resource:{kind:"bot",id:botId}},{status:202});
    });
    const api=demoApi({client,options:{baseUrl:"https://test.invalid/api/v1",signal:new AbortController().signal},
        headers:()=>({"X-CSRF-Token":"test-proof"}),session:{tenantId},scope,
        request:async(send,validate)=>{
            const result=await send();assert.ok(result.response.ok);assert.ok(validate(result.data));return result.data;
        }});
    assert.equal((await api.lifecycle({scope,botId,revision:"7"},"paused",key)).operationId,operationId);
    resultScope={...scope,accountId:randomUUID()};
    await assert.rejects(api.lifecycle({scope,botId,revision:"7"},"paused",key),/Unexpected PAPER scope/);
    await assert.rejects(api.lifecycle({scope:resultScope,botId,revision:"7"},"paused",key),/Unexpected PAPER scope/);
    assert.equal(requests,2);
});
