import {verifyToken} from "./jwt.js";

export function createAuthHook(jwtSecret){
    return async function authHook(request, reply){
        const authHeader = request.headers.authorization;
        
        if(!authHeader || typeof authHeader!=='string'){
            return reply.code(401).send({error: 'Authorization header is not provided'});
        }
        
        const parts = authHeader.split(' ');
        if(parts.length!==2||parts[0]!=='Bearer'||!parts[1]){
            return reply.code(401).send({error: 'Provided invalid scheme'});
        }
        
        const token = parts[1];
        
        try{
            const payload = verifyToken(token, jwtSecret);
            request.user = payload;
        }catch (err){
            return reply.code(401).send({error: err.message || 'Invalid or expired token'});
        }
        
    };
}
