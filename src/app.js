import path from 'node:path';
import {fileURLToPath} from 'node:url';
import Fastify from 'fastify';
import fastifyStatic from '@fastify/static';
import {signToken} from "./jwt.js";
import {createAuthHook} from "./hook.js";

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
    
    app.register(async function apiRoutes(api){
        api.addHook('onRequest', createAuthHook(config.jwtSecret));
        
        api.get('/products', async (request, reply) => {
            const {page, limit, search} = request.query || {};
            
            const targetURL = new URL(config.externalApiUrl);
            if(page !== undefined){
                targetURL.searchParams.set('page', String(page));
            }
            if(limit !== undefined){
                targetURL.searchParams.set('limit', String(limit));
            }
            if(search !== undefined){
                targetURL.searchParams.set('search', String(search));
            }
            
            try{
                const response = await fetch(targetURL.toString());
                if(!response.ok){
                    return reply.code(502).send({error: 'External api returned error', status: response.status});
                }
                const data = await response.json();
                return reply.code(200).send(data);
            }catch (err){
                request.log.error(err);
                return reply.code(502).send({error: "External api is unavialable"});
            }
        });
    }, {prefix: '/api'});
    
    return app;
}