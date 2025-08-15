// Extension Pairing Logic

document.addEventListener('DOMContentLoaded', function () {
  const statusElement = document.getElementById('status');
  const statusText = document.getElementById('statusText');
  const userInfo = document.getElementById('userInfo');
  const userIdSpan = document.getElementById('userId');
  const userEmailSpan = document.getElementById('userEmail');
  const closeBtn = document.getElementById('closeBtn');

  // Get URL parameters
  const urlParams = new URLSearchParams(window.location.search);
  const userId = urlParams.get('user_id');
  const userEmail = urlParams.get('user_email');
  const authToken = urlParams.get('auth_token');

  async function initializePairing() {
    try {
      updateStatus('checking', 'Validating pairing parameters...');

      // Validate required parameters
      if (!userId || !userEmail || !authToken) {
        throw new Error('Missing required pairing parameters');
      }

      // Verify the auth token with the backend
      const isValid = await verifyAuthToken(authToken, userId);

      if (!isValid) {
        throw new Error('Invalid authentication token');
      }

      // Store user information securely
      await chrome.storage.local.set({
        userId: userId,
        userEmail: userEmail,
        authToken: authToken,
        pairedAt: new Date().toISOString(),
        isPaired: true,
      });

      // Update UI to show success
      updateStatus(
        'success',
        'Extension successfully paired with your account!'
      );

      // Show user information
      userIdSpan.textContent = userId;
      userEmailSpan.textContent = userEmail;
      userInfo.style.display = 'block';
      closeBtn.style.display = 'block';

      // Send success message to background script
      chrome.runtime.sendMessage({
        type: 'PAIRING_SUCCESS',
        data: {
          userId: userId,
          userEmail: userEmail,
        },
      });
    } catch (error) {
      console.error('Pairing error:', error);
      updateStatus('error', `Pairing failed: ${error.message}`);

      // Show close button even on error
      closeBtn.style.display = 'block';
    }
  }

  async function verifyAuthToken(token, userId) {
    try {
      const response = await fetch(
        'http://localhost:5000/api/auth/verify-token',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            token: token,
            userId: userId,
          }),
        }
      );

      if (!response.ok) {
        return false;
      }

      const data = await response.json();
      return data.valid === true;
    } catch (error) {
      console.error('Token verification error:', error);
      return false;
    }
  }

  function updateStatus(type, message) {
    statusElement.className = `status ${type}`;
    statusText.textContent = message;

    // Remove spinner for success/error states
    const spinner = statusElement.querySelector('.spinner');
    if (type !== 'checking' && spinner) {
      spinner.style.display = 'none';
    }
  }

  // Initialize pairing process
  initializePairing();
});
