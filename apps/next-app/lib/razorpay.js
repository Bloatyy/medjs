'use client';

const RAZORPAY_SCRIPT_URL = 'https://checkout.razorpay.com/v1/checkout.js';

function getWindowRazorpay() {
  return (window).Razorpay;
}

/**
 * Loads the official Razorpay Checkout script once into the browser.
 */
export function loadRazorpayCheckoutScript() {
  const existing = getWindowRazorpay();
  if (existing) {
    return Promise.resolve(existing);
  }

  return new Promise((resolve, reject) => {
    const existingScript = document.querySelector(
      `script[src="${RAZORPAY_SCRIPT_URL}"]`,
    );

    const handleLoad = () => {
      const ctor = getWindowRazorpay();
      if (ctor) {
        resolve(ctor);
      } else {
        reject(new Error('Razorpay checkout script loaded without exposing Razorpay.'));
      }
    };

    const handleError = () => {
      reject(new Error('Failed to load Razorpay Checkout. Check your network connection.'));
    };

    if (existingScript) {
      existingScript.addEventListener('load', handleLoad, { once: true });
      existingScript.addEventListener('error', handleError, { once: true });
      return;
    }

    const script = document.createElement('script');
    script.src = RAZORPAY_SCRIPT_URL;
    script.async = true;
    script.addEventListener('load', handleLoad, { once: true });
    script.addEventListener('error', handleError, { once: true });
    document.body.appendChild(script);
  });
}
