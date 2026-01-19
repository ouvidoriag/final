module.exports = {
    apps: [{
        name: "ouvidoria-dashboard",
        script: "./src/server.js",
        instances: 2,
        exec_mode: "cluster",
        max_memory_restart: "1G",
        node_args: "--max-old-space-size=2048",
        env: {
            NODE_ENV: "production",
            PORT: 3000
        },
        watch: false,
        autorestart: true,
        exp_backoff_restart_delay: 100,
        log_date_format: "YYYY-MM-DD HH:mm Z"
    }]
};
