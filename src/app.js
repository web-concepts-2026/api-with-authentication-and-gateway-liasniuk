import path from 'node:path';
import {fileURLToPath} from 'node:url';
import Fastify from 'fastify';
import fastifyStatic from '@fastify/static';
import {signToken} from "./jwt.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export function build(config){
    const app = Fastify({
        logger: config.logger ?? true
    });
    
    app.register(fastifyStatic, {
        root: path.join(__dirname, '..', 'public'),
        prefix: '/'
    });
    
    app.post('/auth', async (request, reply) => {
        const {login, password} = request.body || {};
        if(typeof login !== 'string'||typeof password!=='string'||login!==config.appLogin||password!==config.appPassword){
            return reply.code(401).send({error: 'Invalid login or password'});
        }
        const token = signToken({login}, config.jwtSecret);
        return reply.code(200).send({token});
    });
    
    return app;
}