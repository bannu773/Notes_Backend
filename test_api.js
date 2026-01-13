const fetch = require('node-fetch'); // You might need to install this or use built-in fetch if node version supports it
// Since we are in a node environment that might not have fetch, let's use http
const http = require('http');

const data = JSON.stringify({
    name: 'Test Category',
    order: 999
});

const options = {
    hostname: 'localhost',
    port: 5000,
    path: '/api/categories',
    method: 'POST',
    headers: {
        'Content-Type': 'application/json',
        'Content-Length': data.length
    }
};

const req = http.request(options, (res) => {
    console.log(`statusCode: ${res.statusCode}`);

    res.on('data', (d) => {
        process.stdout.write(d);
    });
});

req.on('error', (error) => {
    console.error(error);
});

req.write(data);
req.end();
