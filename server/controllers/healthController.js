// controllers/healthController.js
export const getHealth = (req, res) => {
    res.json({
        status: 'ok',
        service: 'teamboard-api',
        time: new Date().toISOString(),
    });
};
