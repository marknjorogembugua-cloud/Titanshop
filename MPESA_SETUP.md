# M-Pesa STK Push Integration Setup Guide

This guide will help you set up M-Pesa STK Push payment integration for TITANSPORTS.

## Prerequisites

1. **Node.js and npm** installed on your system
2. **M-Pesa Developer Account** from Safaricom Developer Portal
3. **M-Pesa API Credentials** (Consumer Key, Consumer Secret, Passkey, Shortcode)

## Step 1: Get M-Pesa API Credentials

1. Go to [Safaricom Developer Portal](https://developer.safaricom.co.ke/)
2. Create an account or log in
3. Create a new app and select "M-Pesa"
4. Copy your **Consumer Key** and **Consumer Secret**
5. Go to your app settings and get your **Passkey**
6. Note your **Shortcode** (usually provided by Safaricom)

## Step 2: Install Dependencies

Since npm is not available on your system, you'll need to:

1. **Install Node.js** from [nodejs.org](https://nodejs.org/)
2. **Install npm** (comes with Node.js)
3. Then run:
   ```bash
   npm install
   ```

The required dependencies are already listed in `package.json`:
- express
- cors
- axios
- dotenv

## Step 3: Set Up Environment Variables

Create a `.env` file in your project root directory with the following variables:

```env
# M-Pesa Configuration
MPESA_CONSUMER_KEY=your_consumer_key_here
MPESA_CONSUMER_SECRET=your_consumer_secret_here
MPESA_PASSKEY=your_passkey_here
MPESA_SHORTCODE=174379
MPESA_ENVIRONMENT=sandbox
MPESA_CALLBACK_URL=https://yourdomain.com/mpesa/callback
```

**Important Notes:**
- Replace `your_consumer_key_here` with your actual Consumer Key
- Replace `your_consumer_secret_here` with your actual Consumer Secret
- Replace `your_passkey_here` with your actual Passkey
- `MPESA_SHORTCODE` is usually `174379` for sandbox
- `MPESA_ENVIRONMENT` should be `sandbox` for testing, `production` for live
- `MPESA_CALLBACK_URL` should be your actual domain URL for production

## Step 4: Start the Server

```bash
npm start
```

The server will start on port 3000 (or the port specified in your environment).

## Step 5: Test the Integration

### Sandbox Testing

1. Add items to your cart
2. Proceed to checkout
3. Select "M-Pesa" as payment method
4. Enter a test phone number (format: 254XXXXXXXXX)
5. Click "Pay with M-Pesa"
6. You should receive an STK push prompt on your phone
7. Enter your M-Pesa PIN to complete the payment

### Test Credentials for Sandbox

- **Test Phone Number**: Use any valid Safaricom number
- **Test PIN**: Use your actual M-Pesa PIN (sandbox uses real M-Pesa)
- **Test Amount**: Small amounts (KSH 1-10) for testing

## Step 6: Going Live

### Update Environment Variables

Change the following in your `.env` file:

```env
MPESA_ENVIRONMENT=production
MPESA_CONSUMER_KEY=your_production_consumer_key
MPESA_CONSUMER_SECRET=your_production_consumer_secret
MPESA_PASSKEY=your_production_passkey
MPESA_SHORTCODE=your_production_shortcode
MPESA_CALLBACK_URL=https://yourdomain.com/mpesa/callback
```

### Important Production Requirements

1. **HTTPS Required**: Your callback URL must use HTTPS
2. **Public URL**: Your callback URL must be publicly accessible
3. **Real Credentials**: Use production credentials from Safaricom
4. **Test First**: Make a small test payment before going fully live
5. **Monitor**: Monitor transactions in your database/logs

## How It Works

### STK Push Flow

1. Customer enters phone number in checkout
2. Frontend sends request to `/api/mpesa/stkpush` endpoint
3. Server authenticates with M-Pesa API
4. Server sends STK push request to M-Pesa
5. Customer receives prompt on phone
6. Customer enters M-Pesa PIN
7. M-Pesa processes payment
8. M-Pesa sends callback to your server
9. Server updates order status
10. Customer receives confirmation

### API Endpoints

- **POST /api/mpesa/stkpush**: Initiates STK push payment
- **POST /mpesa/callback**: Receives payment status from M-Pesa
- **GET /api/health**: Health check endpoint

## Troubleshooting

### Common Issues

**Issue: "npm is not recognized"**
- Solution: Install Node.js from nodejs.org

**Issue: Invalid phone number format**
- Solution: Ensure phone number is in format 254XXXXXXXXX

**Issue: STK push not received**
- Solution: Check phone number is active and has M-Pesa enabled

**Issue: Payment timeout**
- Solution: Customer may have cancelled or entered wrong PIN

**Issue: Callback not received**
- Solution: Ensure callback URL is publicly accessible and uses HTTPS

### Debug Mode

Enable debug logging by setting:
```env
DEBUG=true
```

## Security Considerations

1. **Never commit `.env` file** to version control
2. **Use HTTPS** for production callback URLs
3. **Validate all inputs** from M-Pesa callbacks
4. **Implement rate limiting** to prevent abuse
5. **Monitor transactions** for suspicious activity
6. **Keep credentials secure** and rotate them regularly

## Support

For M-Pesa API issues:
- [Safaricom Developer Portal](https://developer.safaricom.co.ke/)
- [M-Pesa API Documentation](https://developer.safaricom.co.ke/APIs)

For integration issues:
- Check server logs for error messages
- Verify environment variables are set correctly
- Ensure all dependencies are installed
- Test with sandbox environment first

## Next Steps

1. Test the integration thoroughly in sandbox
2. Set up proper error handling and logging
3. Implement database integration for order tracking
4. Set up monitoring for payment callbacks
5. Go live with production credentials
6. Monitor transactions and optimize performance
