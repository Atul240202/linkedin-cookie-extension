// LinkedIn Cookie Extension - Popup Script

document.addEventListener('DOMContentLoaded', function () {
  // Get DOM elements
  const statusElement = document.getElementById('status');
  const statusText = statusElement.querySelector('.status-text');
  const statusDot = statusElement.querySelector('.status-dot');
  const captureBtn = document.getElementById('captureBtn');
  const clearBtn = document.getElementById('clearBtn');
  const loginBtn = document.getElementById('loginBtn');
  const loginSection = document.getElementById('loginSection');
  const loginForm = document.getElementById('loginForm');
  const infoElement = document.getElementById('info');

  // Initialize extension
  initializeExtension();

  // Event listeners
  captureBtn.addEventListener('click', captureCookies);
  clearBtn.addEventListener('click', clearData);
  loginBtn.addEventListener('click', showLoginForm);
  loginForm.addEventListener('submit', handleLogin);

  // Listen for messages from background script
  chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.type === 'PAIRING_SUCCESS') {
      updateStatus('success', 'Extension successfully paired!');
      captureBtn.disabled = false;
      loginBtn.style.display = 'none';
      loginSection.style.display = 'none';
      infoElement.textContent = `Extension is paired with ${request.data.userEmail}. Ready to capture LinkedIn tokens.`;
    } else if (request.type === 'PAIRING_ERROR') {
      updateStatus('error', `Pairing failed: ${request.error}`);
      infoElement.textContent = 'Failed to pair extension. Please try again.';
    }
  });

  async function initializeExtension() {
    try {
      updateStatus('checking', 'Checking extension status...');

      // Check pairing status from background script
      chrome.runtime.sendMessage(
        {
          action: 'CHECK_PAIRING_STATUS',
        },
        (response) => {
          if (response && response.success) {
            if (response.isPaired && response.userId) {
              updateStatus('success', `Paired with ${response.userEmail}`);
              captureBtn.disabled = false;
              loginBtn.style.display = 'none';
              loginSection.style.display = 'none';
              infoElement.textContent = `Extension is paired with your account. Ready to capture LinkedIn tokens.`;
            } else {
              updateStatus('error', 'Extension not paired');
              captureBtn.disabled = true;
              loginBtn.style.display = 'block';
              infoElement.textContent =
                'Please pair the extension with your dashboard account.';
            }
          } else {
            updateStatus('error', 'Error checking pairing status');
            infoElement.textContent =
              'Failed to check pairing status. Please try again.';
          }
        }
      );

      // Check if we're on LinkedIn
      const tabs = await chrome.tabs.query({
        active: true,
        currentWindow: true,
      });
      const currentTab = tabs[0];

      if (currentTab.url && currentTab.url.includes('linkedin.com')) {
        // Get pairing status again to check if we can capture
        chrome.runtime.sendMessage(
          {
            action: 'CHECK_PAIRING_STATUS',
          },
          (response) => {
            if (response && response.success && response.isPaired) {
              updateStatus('success', 'LinkedIn detected - Ready to capture');
              captureBtn.disabled = false;
            }
          }
        );
      } else {
        // Get pairing status to check if we should show "navigate to LinkedIn" message
        chrome.runtime.sendMessage(
          {
            action: 'CHECK_PAIRING_STATUS',
          },
          (response) => {
            if (response && response.success && response.isPaired) {
              updateStatus('checking', 'Please navigate to LinkedIn');
              captureBtn.disabled = true;
            }
          }
        );
      }
    } catch (error) {
      console.error('Initialization error:', error);
      updateStatus('error', 'Error initializing extension');
    }
  }

  function showLoginForm() {
    loginSection.style.display = 'block';
    loginBtn.style.display = 'none';
  }

  async function handleLogin(e) {
    e.preventDefault();

    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;

    if (!email || !password) {
      updateStatus('error', 'Please enter both email and password');
      return;
    }

    updateStatus('checking', 'Pairing with dashboard...');

    try {
      // Send login request to background script
      chrome.runtime.sendMessage(
        {
          action: 'LOGIN_PAIR',
          data: { email, password },
        },
        (response) => {
          if (response && response.success) {
            updateStatus('success', 'Extension paired successfully!');
            captureBtn.disabled = false;
            loginBtn.style.display = 'none';
            loginSection.style.display = 'none';
            infoElement.textContent = `Extension is paired with ${email}. Ready to capture LinkedIn tokens.`;
          } else {
            updateStatus('error', response?.error || 'Login failed');
            infoElement.textContent =
              'Failed to pair extension. Please check your credentials.';
          }
        }
      );
    } catch (error) {
      console.error('Login error:', error);
      updateStatus('error', 'Login failed');
      infoElement.textContent = 'Failed to pair extension. Please try again.';
    }
  }

  async function captureCookies() {
    try {
      updateStatus('checking', 'Capturing LinkedIn tokens...');
      captureBtn.disabled = true;

      // Check pairing status first
      chrome.runtime.sendMessage(
        {
          action: 'CHECK_PAIRING_STATUS',
        },
        (pairingResponse) => {
          if (
            !pairingResponse ||
            !pairingResponse.success ||
            !pairingResponse.isPaired
          ) {
            updateStatus('error', 'Extension not paired with account');
            infoElement.textContent =
              'Please pair the extension with your account first.';
            captureBtn.disabled = false;
            return;
          }

          // Check if we're on LinkedIn
          chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
            const currentTab = tabs[0];

            if (!currentTab.url?.includes('linkedin.com')) {
              updateStatus('error', 'Please navigate to LinkedIn first');
              infoElement.textContent =
                'You need to be on a LinkedIn page to capture tokens.';
              captureBtn.disabled = false;
              return;
            }

            // Send message to background script to extract tokens
            chrome.runtime.sendMessage(
              {
                action: 'EXTRACT_TOKENS',
              },
              (response) => {
                if (response && response.success) {
                  updateStatus(
                    'success',
                    'LinkedIn tokens captured successfully!'
                  );
                  infoElement.textContent = `Successfully captured ${
                    Object.keys(response.tokens.cookies).length
                  } cookies and other tokens.`;
                } else {
                  updateStatus('error', 'Failed to capture tokens');
                  infoElement.textContent =
                    response?.error ||
                    'An error occurred while capturing tokens.';
                }
                captureBtn.disabled = false;
              }
            );
          });
        }
      );
    } catch (error) {
      console.error('Token capture error:', error);
      updateStatus('error', 'Error capturing tokens');
      infoElement.textContent = 'Failed to capture tokens. Please try again.';
      captureBtn.disabled = false;
    }
  }

  async function clearData() {
    try {
      updateStatus('checking', 'Clearing data...');

      // Send message to background script to clear data
      chrome.runtime.sendMessage(
        {
          action: 'clearStoredData',
        },
        (response) => {
          if (response && response.success) {
            updateStatus('success', 'Data cleared');
            infoElement.textContent =
              'All stored data has been cleared. You will need to pair the extension again.';
            loginBtn.style.display = 'block';
            loginSection.style.display = 'none';

            // Reinitialize to update status
            setTimeout(initializeExtension, 1000);
          } else {
            updateStatus('error', 'Error clearing data');
            infoElement.textContent =
              response?.error || 'Failed to clear data.';
          }
        }
      );
    } catch (error) {
      console.error('Clear data error:', error);
      updateStatus('error', 'Error clearing data');
    }
  }

  function updateStatus(type, message) {
    statusText.textContent = message;
    statusDot.className = `status-dot ${type}`;
  }
});
