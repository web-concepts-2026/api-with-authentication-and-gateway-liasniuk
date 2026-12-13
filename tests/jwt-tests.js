import {describe, it} from 'node:test';
import assert from 'node:assert/strict';
import {signToken, verifyToken} from "../src/jwt.js";

describe('jwt module signToken&verifyToken', ()=>{
    const secret = 'my-secret-test';
    const now = 1_000_000_000;
    
    it('signs and verifies token with login, iat, expiration', ()=>{
        const token = signToken({login: 'admin'}, secret, now);
        const parts = token.split('.');

        assert.equal(parts.length, 3);
        
        const payload = verifyToken(token, secret, now+60);
        assert.equal(payload.login, 'admin');
        assert.equal(payload.iat, now);
        assert.equal(payload.exp, now+900);
    });
    
    it('throws if signing or verifying without secret', ()=>{
        assert.throws(()=>signToken({login: 'admin'}, ''));
        const token = signToken({login: 'admin'}, secret, now);
        assert.throws(()=>verifyToken(token, ''));
        
    });
    
    it('reject signing via different secrets one token', ()=>{
        const token = signToken({login: 'admin'}, secret, now);
        assert.throws(()=>verifyToken(token, 'wrong-secret', now), /Invalid signature/);
    });
    
    it('reject expired token', ()=>{
        const token = signToken({login: 'admin'}, secret, now);
        assert.throws(()=>verifyToken(token, secret, now+900), /Token is expired/);
    });
    
    it('verifying the data integrity', ()=>{
        const token = signToken({ login: 'user' }, secret, now);
        const [header, , sign] = token.split('.');
        const forgetPayload = Buffer.from(JSON.stringify({login: 'admin', iat: now, exp: now+900})).toString('base64url');
        const tamperedToken = `${header}.${forgetPayload}.${sign}`;
        assert.throws(()=>verifyToken(tamperedToken, secret, now), /Invalid signature/);
    });
    
    it('reject tokens with wrong structure', ()=>{
        assert.throws(()=>verifyToken('non-jwt', secret, now));
        assert.throws(()=>verifyToken(null, secret, now));
    });
});