// ============================================
// STRIPE-HANDLER.JS - Stripe Payment Integration
// Phase 4: Stripe Payment with Backend
// ============================================

import { getCartSummary } from './cart.js';

// Initialize Stripe with publishable key
// IMPORTANT: Replace with your actual publishable key
// For production, use environment variables
const STRIPE_PUBLISHABLE_KEY = window.STRIPE_PUBLISHABLE_KEY || 'pk_test_YOUR_PUBLISHABLE_KEY_HERE';

// Backend URL - automatically detects environment
const BACKEND_URL = window.BACKEND_URL || 
    (window.location.hostname === 'localhost' 
        ? 'http://localhost:3000' 
        : ''); // Empty string uses same origin for Netlify/Vercel

let stripe = null;

// Initialize Stripe when script loads
function initializeStripe() {
    if (typeof Stripe === 'undefined') {
        console.warn('⚠️ Stripe.js not loaded. Make sure to include the Stripe script in your HTML.');
        return false;
    }

    try {
        stripe = Stripe(STRIPE_PUBLISHABLE_KEY);
        console.log('✅ Stripe initialized successfully');
        return true;
    } catch (error) {
        console.error('❌ Failed to initialize Stripe:', error);
        return false;
    }
}

// Initialize on load
initializeStripe();

// Create Stripe checkout session
export async function createCheckoutSession() {
    if (!stripe) {
        const initialized = initializeStripe();
        if (!initialized) {
            console.error('❌ Stripe not available');
            alert('Payment system is not available. Please try again later.');
            return;
        }
    }
    
    const cartSummary = getCartSummary();
    
    // Show loading state
    showLoadingOverlay('Processing payment...');
    
    try {
        // Prepare line items for Stripe
        const lineItems = cartSummary.items.map(item => ({
            price_data: {
                currency: 'inr',
                product_data: {
                    name: item.name,
                    description: item.weight,
                },
                unit_amount: Math.round(item.price * 100), // Convert to paise
            },
            quantity: item.quantity,
        }));
        
        // Add handling charge
        if (cartSummary.handlingCharge > 0) {
            lineItems.push({
                price_data: {
                    currency: 'inr',
                    product_data: {
                        name: 'Handling Charge',
                        description: 'Service fee',
                    },
                    unit_amount: Math.round(cartSummary.handlingCharge * 100),
                },
                quantity: 1,
            });
        }
        
        console.log('💳 Creating Stripe checkout session...');
        
        // Determine the correct endpoint URL
        const endpoint = `${BACKEND_URL}${BACKEND_URL ? '/api' : '/.netlify/functions'}/create-checkout-session`;
        
        // Call backend to create session
        const response = await fetch(endpoint, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                lineItems: lineItems,
                successUrl: `${window.location.origin}/success.html?session_id={CHECKOUT_SESSION_ID}`,
                cancelUrl: `${window.location.origin}/cancel.html`,
            }),
        });
        
        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.message || 'Failed to create checkout session');
        }
        
        const session = await response.json();
        
        console.log('✅ Session created:', session.id);
        
        // Redirect to Stripe Checkout
        const result = await stripe.redirectToCheckout({
            sessionId: session.id,
        });
        
        if (result.error) {
            throw new Error(result.error.message);
        }
        
    } catch (error) {
        console.error('❌ Payment error:', error);
        hideLoadingOverlay();
        
        // Check if backend is available
        if (error.message.includes('Failed to fetch') || error.message.includes('NetworkError')) {
            showPaymentError(
                'Backend server not available',
                'The payment server is not running. Please start the backend server or use demo mode.',
                true
            );
        } else {
            showPaymentError('Payment Failed', error.message, false);
        }
    }
}

// Simulate Stripe checkout (for demo/development only)
async function simulateStripeCheckout(cartSummary) {
    console.log('🎭 Simulating Stripe checkout...');
    
    hideLoadingOverlay();
    
    // Show a confirmation dialog
    const proceed = confirm(
        `⚠️ DEMO MODE - Backend Not Connected\n\n` +
        `Total Amount: ₹${cartSummary.total.toFixed(2)}\n\n` +
        `The payment backend is not running.\n\n` +
        `Options:\n` +
        `1. Start backend: cd server && npm install && npm start\n` +
        `2. Deploy to Netlify/Vercel with environment variables\n` +
        `3. Click OK to simulate successful payment (demo only)`
    );
    
    if (proceed) {
        showLoadingOverlay('Simulating payment...');
        
        // Simulate processing delay
        await new Promise(resolve => setTimeout(resolve, 2000));
        
        // Clear cart and redirect to success page
        localStorage.removeItem('blinkitCart');
        window.location.href = 'success.html?demo=true';
    }
}

// Show loading overlay
function showLoadingOverlay(message = 'Processing...') {
    let overlay = document.getElementById('payment-loading-overlay');
    
    if (!overlay) {
        overlay = document.createElement('div');
        overlay.id = 'payment-loading-overlay';
        overlay.className = 'loading-overlay';
        overlay.innerHTML = `
            <div style="text-align: center; background: white; padding: 40px; border-radius: 12px; box-shadow: 0 4px 20px rgba(0,0,0,0.2);">
                <div class="spinner"></div>
                <p style="margin-top: 20px; font-size: 18px; color: #333;">${message}</p>
            </div>
        `;
        document.body.appendChild(overlay);
    } else {
        overlay.querySelector('p').textContent = message;
        overlay.style.display = 'flex';
    }
}

// Hide loading overlay
function hideLoadingOverlay() {
    const overlay = document.getElementById('payment-loading-overlay');
    if (overlay) {
        overlay.style.display = 'none';
    }
}

// Show payment error
function showPaymentError(title, message, showBackendHelp = false) {
    const errorDiv = document.createElement('div');
    errorDiv.style.cssText = `
        position: fixed;
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%);
        background: white;
        padding: 30px;
        border-radius: 12px;
        box-shadow: 0 4px 20px rgba(0,0,0,0.3);
        z-index: 10000;
        max-width: 500px;
        width: 90%;
    `;
    
    let helpText = '';
    if (showBackendHelp) {
        helpText = `
            <div style="background: #fff3cd; padding: 15px; border-radius: 8px; margin-top: 15px;">
                <strong>💡 Quick Fix:</strong><br>
                <ol style="margin: 10px 0; padding-left: 20px; text-align: left;">
                    <li>Open terminal in project folder</li>
                    <li>Run: <code style="background: #f0f0f0; padding: 2px 6px; border-radius: 3px;">cd server && npm install && npm start</code></li>
                    <li>Or deploy to Netlify/Vercel</li>
                    <li>Or click "Try Demo Mode" below</li>
                </ol>
            </div>
        `;
    }
    
    errorDiv.innerHTML = `
        <h2 style="color: #e74c3c; margin-bottom: 15px;">❌ ${title}</h2>
        <p style="color: #666; margin-bottom: 15px;">${message}</p>
        ${helpText}
        <div style="display: flex; gap: 10px; margin-top: 20px; justify-content: center;">
            ${showBackendHelp ? '<button id="demo-mode-btn" style="padding: 10px 20px; background: #f8cb46; color: #333; border: none; border-radius: 6px; cursor: pointer; font-weight: 600;">Try Demo Mode</button>' : ''}
            <button id="close-error-btn" style="padding: 10px 20px; background: #54b226; color: white; border: none; border-radius: 6px; cursor: pointer; font-weight: 600;">OK</button>
        </div>
    `;
    
    document.body.appendChild(errorDiv);
    
    document.getElementById('close-error-btn').onclick = () => {
        errorDiv.remove();
    };
    
    if (showBackendHelp) {
        document.getElementById('demo-mode-btn').onclick = async () => {
            errorDiv.remove();
            const cartSummary = getCartSummary();
            await simulateStripeCheckout(cartSummary);
        };
    }
}

// Handle successful payment (called on success page)
export async function handlePaymentSuccess() {
    console.log('✅ Payment successful');
    
    // Get session ID from URL
    const urlParams = new URLSearchParams(window.location.search);
    const sessionId = urlParams.get('session_id');
    const isDemo = urlParams.get('demo');
    
    if (isDemo) {
        console.log('🎭 Demo mode - payment simulated');
        return;
    }
    
    if (sessionId) {
        console.log('Session ID:', sessionId);
        
        try {
            // Verify payment with backend
            const endpoint = `${BACKEND_URL}${BACKEND_URL ? '/api' : '/.netlify/functions'}/verify-payment?session_id=${sessionId}`;
            
            const response = await fetch(endpoint);
            
            if (response.ok) {
                const data = await response.json();
                console.log('Payment verified:', data);
                
                // Save order details if needed
                if (data.success) {
                    localStorage.setItem('lastOrder', JSON.stringify({
                        sessionId: sessionId,
                        amount: data.amount_total / 100,
                        currency: data.currency,
                        email: data.customer_email,
                        timestamp: new Date().toISOString()
                    }));
                }
            }
        } catch (error) {
            console.error('Error verifying payment:', error);
            // Don't show error to user, payment was successful
        }
    }
    
    // Clear cart from localStorage
    localStorage.removeItem('blinkitCart');
}

// Handle cancelled payment (called on cancel page)
export function handlePaymentCancel() {
    console.log('❌ Payment cancelled');
    
    // Cart items are preserved, user can try again
}

/*
 * BACKEND IMPLEMENTATION GUIDE (Node.js + Express example)
 * 
 * You need to create a simple backend endpoint to handle Stripe sessions.
 * This can be deployed to Vercel, Netlify Functions, or any Node.js server.
 * 
 * Example code:
 * 
 * const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
 * 
 * app.post('/api/create-checkout-session', async (req, res) => {
 *   try {
 *     const { lineItems, successUrl, cancelUrl } = req.body;
 *     
 *     const session = await stripe.checkout.sessions.create({
 *       payment_method_types: ['card'],
 *       line_items: lineItems,
 *       mode: 'payment',
 *       success_url: successUrl,
 *       cancel_url: cancelUrl,
 *     });
 *     
 *     res.json({ id: session.id });
 *   } catch (error) {
 *     res.status(500).json({ error: error.message });
 *   }
 * });
 * 
 * For Netlify Functions, create: netlify/functions/create-checkout-session.js
 * For Vercel Functions, create: api/create-checkout-session.js
 */

/*
 * STRIPE TEST CARDS
 * Use these card numbers for testing:
 * 
 * Success: 4242 4242 4242 4242
 * Declined: 4000 0000 0000 0002
 * Requires Auth: 4000 0025 0000 3155
 * 
 * Use any future expiry date, any 3-digit CVC, and any postal code.
 */

export { stripe };
