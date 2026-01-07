// Netlify Function for Stripe Checkout Session
// File: netlify/functions/create-checkout-session.js
// Deploy to Netlify for serverless backend

const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);

exports.handler = async (event, context) => {
    // Enable CORS
    const headers = {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'Content-Type',
        'Access-Control-Allow-Methods': 'POST, OPTIONS'
    };

    // Handle preflight requests
    if (event.httpMethod === 'OPTIONS') {
        return {
            statusCode: 200,
            headers,
            body: ''
        };
    }

    // Only allow POST requests
    if (event.httpMethod !== 'POST') {
        return {
            statusCode: 405,
            headers,
            body: JSON.stringify({ error: 'Method not allowed' })
        };
    }

    try {
        // Parse request body
        const { lineItems, successUrl, cancelUrl } = JSON.parse(event.body);

        // Validate input
        if (!lineItems || !Array.isArray(lineItems) || lineItems.length === 0) {
            return {
                statusCode: 400,
                headers,
                body: JSON.stringify({ error: 'Invalid line items' })
            };
        }

        // Create Stripe Checkout Session
        const session = await stripe.checkout.sessions.create({
            payment_method_types: ['card'],
            line_items: lineItems,
            mode: 'payment',
            success_url: successUrl || `${process.env.URL}/success.html?session_id={CHECKOUT_SESSION_ID}`,
            cancel_url: cancelUrl || `${process.env.URL}/cancel.html`,
            shipping_address_collection: {
                allowed_countries: ['IN'], // India only for Blinkit
            },
            billing_address_collection: 'required',
        });

        // Return session ID
        return {
            statusCode: 200,
            headers,
            body: JSON.stringify({ 
                id: session.id,
                url: session.url 
            })
        };

    } catch (error) {
        console.error('Error creating checkout session:', error);
        
        return {
            statusCode: 500,
            headers,
            body: JSON.stringify({ 
                error: 'Failed to create checkout session',
                message: error.message 
            })
        };
    }
};
