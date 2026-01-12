import express from 'express';
import cors from 'cors';

const app = express();
const PORT = 8070;

app.use(cors());
app.use(express.json());

// Health Check
app.get('/', (req, res) => {
    res.json({ status: 'ok', message: 'Stakent Backend Running', timestamp: new Date() });
});

// Mock Scanner Endpoint (for later use)
app.get('/api/scan/:address', (req, res) => {
    const { address } = req.params;
    // Mock result based on address length or something arbitrary for now
    res.json({
        address,
        riskScore: 85,
        status: 'SAFE',
        details: {
            ownershipRenounced: true,
            mintFunction: false,
            blacklistFunction: false
        }
    });
});

app.listen(PORT, () => {
    console.log(`Backend server running on http://localhost:${PORT}`);
});
