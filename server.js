import {build} from "./src/app.js";

const config = {
    port: Number(process.env.PORT) || 3000,
    appLogin: process.env.APP_LOGIN,
    appPassword: process.env.APP_PASSWORD,
    jwtSecret: process.env.JWT_SECRET,
    externalApiUrl: process.env.EXTERNAL_API_URL
};

if(!config.appLogin||!config.appPassword||!config.jwtSecret||!config.externalApiUrl){
    console.error('Missed required .env variables');
    process.exit(1);
}

const app = build(config);

try{
    await app.listen({port: config.port, host: '0.0.0.0'});
}catch (err){
    app.log.error(err);
    app.exit(1);
}
