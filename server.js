const express = require('express');
const cors = require('cors');
const axios = require('axios');
const crypto = require('crypto');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname)));

// M-Pesa Configuration
const MPESA_CONFIG = {
    consumerKey: process.env.MPESA_CONSUMER_KEY || 'PHGhZAG0UQnfUva6MfxnaymoX11ykA9dmkpQ56NB0U5vOErR',
    consumerSecret: process.env.MPESA_CONSUMER_SECRET || 'veLnwtPzOuOC9SQu0qObRxy2F3cGJFHCvlAEw4dYsGTusUHJsUAast697xZnScG2',
    passkey: process.env.MPESA_PASSKEY || 'bfb279f9aa9bdbcf158e97dd71a467cd2e0c893059b10f78e6b72ada1ed2c919',
    shortcode: process.env.MPESA_SHORTCODE || '174379',
    environment: process.env.MPESA_ENVIRONMENT || 'sandbox', // sandbox or production
    callbackURL: process.env.MPESA_CALLBACK_URL || 'https://yourdomain.com/mpesa/callback'
};

// M-Pesa API URLs
const MPESA_URLS = {
    sandbox: {
        auth: 'https://sandbox.safaricom.co.ke/oauth/v1/generate?grant_type=client_credentials',
        stkpush: 'https://sandbox.safaricom.co.ke/mpesa/stkpush/v1/processrequest'
    },
    production: {
        auth: 'https://api.safaricom.co.ke/oauth/v1/generate?grant_type=client_credentials',
        stkpush: 'https://api.safaricom.co.ke/mpesa/stkpush/v1/processrequest'
    }
};

// Get M-Pesa access token
async function getMpesaAccessToken() {
    try {
        const auth = Buffer.from(`${MPESA_CONFIG.consumerKey}:${MPESA_CONFIG.consumerSecret}`).toString('base64');
        const response = await axios.get(
            MPESA_URLS[MPESA_CONFIG.environment].auth,
            {
                headers: {
                    'Authorization': `Basic ${auth}`
                }
            }
        );
        return response.data.access_token;
    } catch (error) {
        console.error('Error getting M-Pesa access token:', error);
        throw error;
    }
}

// Generate timestamp for STK push
function generateTimestamp() {
    const date = new Date();
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    const seconds = String(date.getSeconds()).padStart(2, '0');
    return `${year}${month}${day}${hours}${minutes}${seconds}`;
}

// Generate password for STK push
function generatePassword() {
    const timestamp = generateTimestamp();
    const passwordString = `${MPESA_CONFIG.shortcode}${MPESA_CONFIG.passkey}${timestamp}`;
    return Buffer.from(passwordString).toString('base64');
}

// STK Push endpoint
app.post('/api/mpesa/stkpush', async (req, res) => {
    try {
        const { phoneNumber, amount, orderId, customerName } = req.body;

        // Validate phone number (format: 254XXXXXXXXX)
        const formattedPhone = phoneNumber.startsWith('0') 
            ? '254' + phoneNumber.slice(1) 
            : phoneNumber.startsWith('+254') 
            ? phoneNumber.slice(1) 
            : phoneNumber;

        if (!formattedPhone.match(/^254\d{9}$/)) {
            return res.status(400).json({ 
                success: false, 
                message: 'Invalid phone number format. Use format: 254XXXXXXXXX' 
            });
        }

        // Get access token
        const accessToken = await getMpesaAccessToken();

        // Generate STK push parameters
        const timestamp = generateTimestamp();
        const password = generatePassword();

        const stkPushRequest = {
            BusinessShortCode: MPESA_CONFIG.shortcode,
            Password: password,
            Timestamp: timestamp,
            TransactionType: 'CustomerPayBillOnline',
            Amount: Math.round(amount),
            PartyA: formattedPhone,
            PartyB: MPESA_CONFIG.shortcode,
            PhoneNumber: formattedPhone,
            CallBackURL: `${MPESA_CONFIG.callbackURL}?orderId=${orderId}`,
            AccountReference: `TITAN-${orderId}`,
            TransactionDesc: `Payment for order ${orderId} - ${customerName}`
        };

        // Make STK push request
        const response = await axios.post(
            MPESA_URLS[MPESA_CONFIG.environment].stkpush,
            stkPushRequest,
            {
                headers: {
                    'Authorization': `Bearer ${accessToken}`,
                    'Content-Type': 'application/json'
                }
            }
        );

        if (response.data.ResponseCode === '0') {
            res.json({
                success: true,
                message: 'STK push initiated successfully',
                merchantRequestID: response.data.MerchantRequestID,
                checkoutRequestID: response.data.CheckoutRequestID,
                customerMessage: 'Please check your phone and enter your M-Pesa PIN to complete the payment'
            });
        } else {
            res.status(400).json({
                success: false,
                message: response.data.errorMessage || 'STK push failed',
                responseCode: response.data.ResponseCode
            });
        }

    } catch (error) {
        console.error('STK push error:', error);
        res.status(500).json({
            success: false,
            message: 'Error initiating STK push',
            error: error.message
        });
    }
});

// M-Pesa callback endpoint
app.post('/mpesa/callback', async (req, res) => {
    try {
        const { Body } = req.body;
        const { stkCallback } = Body;
        const { MerchantRequestID, CheckoutRequestID, ResultCode, ResultDesc, CallbackMetadata } = stkCallback;

        const orderId = req.query.orderId;

        if (ResultCode === '0') {
            // Payment successful
            const amount = CallbackMetadata.Item.find(item => item.Name === 'Amount').Value;
            const mpesaReceipt = CallbackMetadata.Item.find(item => item.Name === 'MpesaReceiptNumber').Value;
            const transactionDate = CallbackMetadata.Item.find(item => item.Name === 'TransactionDate').Value;
            const phoneNumber = CallbackMetadata.Item.find(item => item.Name === 'PhoneNumber').Value;

            console.log(`Payment successful for order ${orderId}:`, {
                amount,
                mpesaReceipt,
                transactionDate,
                phoneNumber
            });

            // Here you would update your database to mark the order as paid
            // For now, we'll just log it

            res.json({
                ResultCode: 0,
                ResultDesc: 'Payment processed successfully'
            });
        } else {
            // Payment failed
            console.log(`Payment failed for order ${orderId}:`, ResultDesc);

            res.json({
                ResultCode: ResultCode,
                ResultDesc: ResultDesc
            });
        }
    } catch (error) {
        console.error('Callback error:', error);
        res.status(500).json({
            ResultCode: 1,
            ResultDesc: 'Error processing callback'
        });
    }
});

// Health check endpoint
app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', message: 'Server is running' });
});

// Serve static files
app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
    console.log(`M-Pesa environment: ${MPESA_CONFIG.environment}`);
});
