import {describe, it, afterEach} from 'node:test';
import assert from 'node:assert/strict';
import {build} from "../src/app.js";

const testConfig = {
    logger: false,
    appLogin: 'admin',
    appPassword: 'valid',
    jwtSecret: 'secret-test',
    externalApiUrl: 'https://example.com/api/products',
};

describe('App and api gateway integration', ()=>{
    const origFetch = globalThis.fetch;
    afterEach(()=>{
        globalThis.fetch = origFetch;
    });
    
    it('POST /auth return 401 caused wrong credentials', async ()=>{
        const app = build(testConfig);
        const res = await app.inject({
            method:'POST',
            url:'/auth',
            payload: {login: 'admin', password: 'wrong'}
        });
        assert.equal(res.statusCode, 401);
        assert.ok(res.json().error);
    });

    it('POST /auth return 200 due to valid credentials', async ()=>{
        const app = build(testConfig);
        const res = await app.inject({
            method:'POST',
            url:'/auth',
            payload: {login: 'admin', password: 'valid'}
        });
        assert.equal(res.statusCode, 200);
        const body = res.json();
        assert.equal(typeof body.token, 'string');
        assert.equal(body.token.split('.').length, 3);
    });
    
    it('GET /api/products returns 401 without authorization header', async ()=>{
        const app = build(testConfig);
        const res = await app.inject({
            method: 'GET',
            url: '/api/products?page=1&limit=4'
        });
        assert.equal(res.statusCode, 401);
    });
    
    it('GET /api/products returns 401 with invalid token', async ()=>{
        const app = build(testConfig);
        const badScheme = await app.inject({
            method: 'GET',
            url: '/api/products',
            headers: { authorization: 'Basic abc123' }
        });
        assert.equal(badScheme.statusCode, 401);
        const badToken = await app.inject({
            method: 'GET',
            url: '/api/products',
            headers: { authorization: 'Bearer invalid.jwt.token' }
        });
        assert.equal(badToken.statusCode, 401);
    });

    it('GET /api/products proxies query params and return data if authorized', async () => {
        let calledUrl = '';
        globalThis.fetch = async (url) => {
            calledUrl = url;
            return new Response(
                JSON.stringify({
                    data: [{ id: 1, name: 'Mock Laptop', price: 999 }],
                    pagination: { page: 2, totalPages: 3, hasPrev: true, hasNext: true }
                }),
                { status: 200, headers: { 'Content-Type': 'application/json' } }
            );
        };

        const app = build(testConfig);

        const authRes = await app.inject({
            method: 'POST',
            url: '/auth',
            payload: { login: 'admin', password: 'valid' }
        });
        const { token } = authRes.json();

        const apiRes = await app.inject({
            method: 'GET',
            url: '/api/products?page=2&limit=5&search=laptop',
            headers: { authorization: `Bearer ${token}` }
        });

        assert.equal(apiRes.statusCode, 200);
        assert.equal(calledUrl, 'https://example.com/api/products?page=2&limit=5&search=laptop');
        assert.equal(apiRes.json().data[0].name, 'Mock Laptop');
    });
    
    it('GET /api/products return 502 if external api down', async ()=>{
        globalThis.fetch = async ()=>{
            throw new Error('Network fail');
        };
        const app = build(testConfig);
        const authRes = await app.inject({
            method: 'POST',
            url: '/auth',
            payload: {login: 'admin', password: 'valid'}
        });
        const {token} = authRes.json();
        const apiRes = await app.inject({
            method: 'GET',
            url: '/api/products',
            headers: { authorization: `Bearer ${token}` }
        });
        assert.equal(apiRes.statusCode, 502);
    });
});
