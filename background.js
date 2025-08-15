// LinkedIn Cookie Extension - Background Service Worker

// Listen for extension installation
chrome.runtime.onInstalled.addListener((details) => {
  if (details.reason === 'install') {
    console.log('LinkedIn Cookie Extension installed');

    // Initialize extension storage
    chrome.storage.local.set({
      extensionInstalled: true,
      installedAt: new Date().toISOString(),
      isPaired: false,
    });
  }
});

// Listen for tab updates to detect LinkedIn pages
chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.status === 'complete') {
    console.log('Tab updated:', tab.url);

    // Check if it's a LinkedIn page
    if (tab.url?.includes('linkedin.com')) {
      console.log('LinkedIn page detected:', tab.url);

      // Check if user is paired
      chrome.storage.local.get(['isPaired', 'userId'], (result) => {
        if (result.isPaired && result.userId) {
          console.log(
            'User is paired, injecting token extractor',
            result.userId
          );
          chrome.scripting
            .executeScript({
              target: { tabId: tabId },
              files: ['linkedinTokenExtractor.js'],
            })
            .then(() => {
              console.log('Token extractor injected into LinkedIn page');
            })
            .catch((error) => {
              console.error('Error injecting token extractor:', error);
            });
        } else {
          console.log('User not paired, skipping token extraction');
        }
      });
    }
  }
});

// Listen for messages from popup and content scripts
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  console.log('Background received message:', request);

  if (request.action === 'getLinkedInCookies') {
    handleGetLinkedInCookies(sendResponse);
    return true;
  }

  if (request.action === 'clearStoredData') {
    handleClearStoredData(sendResponse);
    return true;
  }

  if (request.action === 'LOGIN_PAIR') {
    handleLoginPair(request.data, sendResponse);
    return true;
  }

  if (request.type === 'PAIRING_SUCCESS') {
    handlePairingSuccess(request.data);
    return true;
  }

  if (request.type === 'LINKEDIN_TOKENS_EXTRACTED') {
    handleLinkedInTokensExtracted(request.data);
    return true;
  }

  if (request.action === 'EXTRACT_TOKENS') {
    handleExtractTokens(request, sender, sendResponse);
    return true;
  }

  if (request.action === 'CHECK_PAIRING_STATUS') {
    handleCheckPairingStatus(sendResponse);
    return true;
  }
});

// Handle login-based pairing
async function handleLoginPair(loginData, sendResponse) {
  try {
    console.log('Processing login pairing:', loginData);

    const { email, password } = loginData;

    if (!email || !password) {
      console.log('Login failed: Missing email or password');
      sendResponse({
        success: false,
        error: 'Email and password are required',
      });
      return;
    }

    console.log('Attempting login with backend...');
    // Login to the backend
    const response = await fetch('http://localhost:5000/api/auth/login', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ email, password }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      console.log('Login failed:', errorData);
      sendResponse({
        success: false,
        error: errorData.message || 'Login failed',
      });
      return;
    }

    const data = await response.json();
    console.log('Login successful, user data:', data.user);

    // Store user information securely
    await chrome.storage.local.set({
      userId: data.user._id || data.user.id,
      userEmail: data.user.email,
      authToken: data.token,
      pairedAt: new Date().toISOString(),
      isPaired: true,
    });

    console.log('Extension paired successfully with user:', data.user.email);

    // Send notification to user
    chrome.notifications.create({
      type: 'basic',
      iconUrl: 'icons/icon48.png',
      title: 'LinkedIn Extension Paired',
      message: `Successfully paired with ${data.user.email}`,
    });

    sendResponse({
      success: true,
      user: data.user,
      message: 'Extension paired successfully',
    });
  } catch (error) {
    console.error('Login pairing error:', error);
    sendResponse({
      success: false,
      error: 'Login failed. Please check your credentials.',
    });
  }
}

// Handle getting LinkedIn cookies
async function handleGetLinkedInCookies(sendResponse) {
  try {
    console.log('Fetching LinkedIn cookies...');
    const cookies = await chrome.cookies.getAll({
      domain: '.linkedin.com',
    });

    console.log('Found LinkedIn cookies:', cookies.length);
    console.log('Cookie details:', cookies);

    // Format cookies to match expected structure
    const formattedCookies = cookies.map((cookie) => ({
      name: cookie.name,
      value: cookie.value,
      domain: cookie.domain,
      path: cookie.path,
      expirationDate: cookie.expirationDate,
      httpOnly: cookie.httpOnly,
      secure: cookie.secure,
      session: cookie.session,
      sameSite: cookie.sameSite,
    }));

    sendResponse({
      success: true,
      cookies: formattedCookies,
      count: formattedCookies.length,
    });
  } catch (error) {
    console.error('Error getting LinkedIn cookies:', error);
    sendResponse({
      success: false,
      error: error.message,
    });
  }
}

// Handle clearing stored data
async function handleClearStoredData(sendResponse) {
  try {
    console.log('Clearing stored data...');
    await chrome.storage.local.remove([
      'linkedinCookies',
      'capturedAt',
      'userId',
      'userEmail',
      'authToken',
      'pairedAt',
      'isPaired',
      'lastTokensExtracted',
      'lastExtractionAt',
      'lastExtractionError',
    ]);

    console.log('Data cleared successfully');
    sendResponse({
      success: true,
      message: 'Data cleared successfully',
    });
  } catch (error) {
    console.error('Error clearing data:', error);
    sendResponse({
      success: false,
      error: error.message,
    });
  }
}

// Handle pairing success
async function handlePairingSuccess(data) {
  console.log('Extension paired successfully with user:', data.userId);

  // Store pairing information
  await chrome.storage.local.set({
    isPaired: true,
    pairedAt: new Date().toISOString(),
  });

  // Send notification to user
  chrome.notifications.create({
    type: 'basic',
    iconUrl: 'icons/icon48.png',
    title: 'LinkedIn Extension Paired',
    message: `Successfully paired with ${data.userEmail}`,
  });
}

async function getDeviceId() {
  return new Promise((resolve) => {
    chrome.storage.local.get('deviceId', async (result) => {
      if (result.deviceId) {
        return resolve(result.deviceId);
      }

      // Generate new UUID if not found
      const newDeviceId = crypto.randomUUID();
      await chrome.storage.local.set({ deviceId: newDeviceId });
      resolve(newDeviceId);
    });
  });
}

function getDeviceName() {
  const platform = navigator.platform || 'Unknown Platform';
  const userAgent = navigator.userAgent || 'Unknown Agent';

  let browser = 'Unknown Browser';
  if (userAgent.includes('Chrome')) browser = 'Chrome';
  else if (userAgent.includes('Firefox')) browser = 'Firefox';
  else if (userAgent.includes('Safari')) browser = 'Safari';

  return `${browser} on ${platform}`;
}

// Handle LinkedIn tokens extracted
async function handleLinkedInTokensExtracted(data) {
  let userId = data.userId;
  if (!userId) {
    const stored = await chrome.storage.local.get('userId');
    userId = stored.userId;
  }

  if (!userId) {
    console.error('No user ID found, cannot send tokens to backend');
    return;
  }
  console.log('~ handleLinkedInTokensExtracted ~ data:', data);
  console.log('Extension paired successfully with user:', userId);
  console.log('Extracted tokens data:', data.tokens);

  const deviceId = await getDeviceId();
  const deviceName = getDeviceName();

  // Check if cookies have changed from last extraction
  const lastExtraction = await chrome.storage.local.get([
    'lastTokensExtracted',
    'lastExtractionAt',
  ]);
  let shouldSendToBackend = true;

  if (
    lastExtraction.lastTokensExtracted &&
    lastExtraction.lastTokensExtracted.cookies
  ) {
    const currentCookies = data.tokens.cookies || [];
    const lastCookies = lastExtraction.lastTokensExtracted.cookies || [];

    // Simple comparison to check if cookies have changed
    const currentCookieString = JSON.stringify(
      currentCookies
        .map((c) => ({ name: c.name, value: c.value }))
        .sort((a, b) => a.name.localeCompare(b.name))
    );
    const lastCookieString = JSON.stringify(
      lastCookies
        .map((c) => ({ name: c.name, value: c.value }))
        .sort((a, b) => a.name.localeCompare(b.name))
    );

    if (currentCookieString === lastCookieString) {
      console.log(
        'Cookies unchanged since last extraction, skipping backend update'
      );
      shouldSendToBackend = false;
    }
  }

  try {
    const AUTH_COOKIE_NAMES = [
      'li_at',
      'JSESSIONID',
      // 'liap',
      // 'lidc',
      // 'bscookie',
      // 'lang',
      // 'lissc',
    ];

    const formattedCookies = data.tokens.cookies
      .filter((cookie) => AUTH_COOKIE_NAMES.includes(cookie.name))
      .map((cookie) => ({
        name: cookie.name,
        value: cookie.value,
        domain: cookie.domain,
        path: cookie.path,
        expires: cookie.expirationDate || -1,
        httpOnly: cookie.httpOnly || false,
        secure: cookie.secure || false,
        session: cookie.session || false,
        sameSite: cookie.sameSite || 'None',
      }));

    console.log('Formatted cookies for storage:', formattedCookies);
    console.log('Total cookies to store:', formattedCookies.length);

    // Store tokens locally as backup regardless of backend update
    await chrome.storage.local.set({
      lastTokensExtracted: {
        ...data.tokens,
        cookies: formattedCookies,
      },
      lastExtractionAt: new Date().toISOString(),
    });

    if (!shouldSendToBackend) {
      console.log('Skipping backend update - cookies unchanged');
      // Send notification for unchanged cookies
      chrome.notifications.create({
        type: 'basic',
        iconUrl: 'icons/icon48.png',
        title: 'LinkedIn Tokens Checked',
        message: 'No changes detected in cookies',
      });
      return;
    }

    console.log(
      'Sending payload to backend:',
      JSON.stringify(
        {
          userId: userId,
          tokens: {
            cookies: formattedCookies,
          },
          extractedAt: new Date().toISOString(),
          deviceId: deviceId,
          deviceName: deviceName,
        },
        null,
        2
      )
    );

    // Send tokens to backend
    const response = await fetch(
      'http://localhost:5000/api/users/linkedin-tokens',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          userId: userId,
          tokens: {
            cookies: formattedCookies,
          },
          extractedAt: new Date().toISOString(),
          deviceId: deviceId,
          deviceName: deviceName,
        }),
      }
    );

    if (response.ok) {
      const result = await response.json();
      console.log('Tokens sent to backend successfully:', result);
      console.log('Backend response:', result);

      console.log('Backend update completed');

      // Create notification message based on whether cookies were updated
      let notificationMessage = '';
      if (result.cookiesUpdated) {
        if (result.newCookiesCount > 0 && result.updatedCookiesCount > 0) {
          notificationMessage = `Updated ${result.updatedCookiesCount} cookies, added ${result.newCookiesCount} new cookies`;
        } else if (result.newCookiesCount > 0) {
          notificationMessage = `Added ${result.newCookiesCount} new cookies`;
        } else if (result.updatedCookiesCount > 0) {
          notificationMessage = `Updated ${result.updatedCookiesCount} cookies`;
        } else {
          notificationMessage = `Processed ${formattedCookies.length} cookies`;
        }
      } else {
        notificationMessage = 'No changes detected in cookies';
      }

      // Send notification
      chrome.notifications.create({
        type: 'basic',
        iconUrl: 'icons/icon48.png',
        title: result.cookiesUpdated
          ? 'LinkedIn Tokens Updated'
          : 'LinkedIn Tokens Checked',
        message: notificationMessage,
      });
    } else {
      const errorText = await response.text();
      console.error(
        'Failed to send tokens to backend:',
        response.status,
        errorText
      );
    }
  } catch (error) {
    console.error('Error sending tokens to backend:', error);

    // Store tokens locally as fallback
    await chrome.storage.local.set({
      lastTokensExtracted: data.tokens,
      lastExtractionAt: new Date().toISOString(),
      lastExtractionError: error.message,
    });

    console.log('Tokens stored locally as fallback due to backend error');
  }
}

// Handle manual token extraction
async function handleExtractTokens(request, sender, sendResponse) {
  try {
    console.log('Manual token extraction requested');

    // Get current tab
    const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
    const currentTab = tabs[0];

    if (!currentTab.url?.includes('linkedin.com')) {
      console.log('Not on LinkedIn page, extraction failed');
      sendResponse({
        success: false,
        error: 'Not on LinkedIn page',
      });
      return;
    }

    console.log('On LinkedIn page, executing token extraction...');

    // Execute content script to extract tokens
    const results = await chrome.scripting.executeScript({
      target: { tabId: currentTab.id },
      function: () => {
        console.log('Executing token extraction...');
        // This function will be injected into the page
        return new Promise((resolve) => {
          // Listen for the custom event from linkedinTokenExtractor.js
          document.addEventListener(
            'linkedinTokensExtracted',
            (event) => {
              console.log(
                'Tokens extracted in content script:',
                event.detail.tokens
              );
              resolve(event.detail.tokens);
            },
            { once: true }
          );

          // Trigger extraction
          const script = document.createElement('script');
          script.src = chrome.runtime.getURL('linkedinTokenExtractor.js');
          document.head.appendChild(script);
        });
      },
    });

    const tokens = results[0].result;
    console.log('Tokens extracted from page:', tokens);

    // Get user info
    const userInfo = await chrome.storage.local.get(['userId']);

    if (userInfo.userId && tokens) {
      console.log('User ID found, sending tokens to backend...');
      // Send tokens to backend
      await handleLinkedInTokensExtracted({
        userId: userInfo.userId,
        tokens: tokens,
      });
    } else {
      console.log('No user ID found, cannot send tokens to backend');
    }

    sendResponse({
      success: true,
      tokens: tokens,
    });
  } catch (error) {
    console.error('Error extracting tokens:', error);
    sendResponse({
      success: false,
      error: error.message,
    });
  }
}

// Handle checking pairing status
async function handleCheckPairingStatus(sendResponse) {
  try {
    console.log('Checking pairing status...');
    const pairingStatus = await chrome.storage.local.get([
      'isPaired',
      'userId',
      'userEmail',
    ]);

    console.log('Current pairing status:', pairingStatus);

    sendResponse({
      success: true,
      isPaired: pairingStatus.isPaired || false,
      userId: pairingStatus.userId,
      userEmail: pairingStatus.userEmail,
    });
  } catch (error) {
    console.error('Error checking pairing status:', error);
    sendResponse({
      success: false,
      error: error.message,
    });
  }
}
