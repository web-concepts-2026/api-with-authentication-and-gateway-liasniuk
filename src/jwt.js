import {createHmac, timingSafeEqual} from 'node:crypto';

const TimeToLeave = 900;

function toBase64(obj){
    return Buffer.from(JSON.stringify(obj)).toString('base64url');
}
function fromBase64(str){
    return JSON.parse(Buffer.from(str, 'base64url').toString('utf8'));
}

function createSign(unsignedToken, secret){
    return createHmac('sha256', secret).update(unsignedToken).digest('base64url');
}

export function  signToken(payload, secret, timeNow = Math.floor(Date.now()/1000)){
    if (!secret){
        throw new Error('Jwt secret is needed');
    }
    const header = {
        alg: 'HS256',
        typ: 'JWT'
    };
    const fullPayload = {
        ...payload,
        iat: timeNow,
        exp: timeNow+TimeToLeave
    };
    
    const unsigned = `${toBase64(header)}.${toBase64(fullPayload)}`;
    const sign = createSign(unsigned, secret);
    
    return `${unsigned}.${sign}`;
}

export function verifyToken(token, secret, timeNow = Math.floor(Date.now()/1000)){
    if(typeof token !== 'string' || !secret){
        throw new Error('Invalid secret');
    }
    const parts = token.split('.');
    if(parts.length !== 3){
        throw new Error('Invalid token');
    }
    const [encHeader, encPayload, signature] = parts;
    const unsignedToken = `${encHeader}.${encPayload}`;
    const expectedSign = createSign(unsignedToken, secret);
    
    const signBuf = Buffer.from(signature);
    const expBuf = Buffer.from(expectedSign);
    
    if(signBuf.length !== expBuf.length || !timingSafeEqual(signBuf, expBuf)){
        throw new Error('Invalid signature');
    }
    
    let header;
    let payload;
    try{
        header = fromBase64(encHeader);
        payload = fromBase64(encPayload);
        
    }catch {
        throw new Error('Invalid encoded token parts');
    }
    
    if(header.alg !== 'HS256' || header.typ !== 'JWT'){
        throw new Error('Unknown token header');
    }
    if(typeof payload.exp !== 'number' || timeNow>=payload.exp){
        throw new Error('Token is expired');
    }
    return payload;
}

