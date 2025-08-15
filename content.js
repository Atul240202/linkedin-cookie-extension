// LinkedIn Cookie Extension - Content Script

console.log('LinkedIn Content Script loaded');

// Listen for messages from background script
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  console.log('Content script received message:', request);

  if (request.action === 'EXTRACT_TOKENS') {
    console.log('Token extraction requested from content script');
    extractTokensFromPage();
    sendResponse({ success: true, message: 'Token extraction initiated' });
  }
});

// Listen for custom events from injected script
document.addEventListener('linkedinTokensExtracted', (event) => {
  console.log('LinkedIn tokens extracted event received:', event.detail);

  const tokens = event.detail.tokens;
  const timestamp = event.detail.timestamp;

  console.log('Extracted tokens summary:', {
    cookiesCount: tokens.cookies ? tokens.cookies.length : 0,
    localStorageKeys: tokens.localStorage
      ? Object.keys(tokens.localStorage).length
      : 0,
    sessionStorageKeys: tokens.sessionStorage
      ? Object.keys(tokens.sessionStorage).length
      : 0,
    linkedinDataKeys: tokens.linkedinData
      ? Object.keys(tokens.linkedinData).length
      : 0,
    timestamp: timestamp,
  });

  // Send tokens to background script
  chrome.runtime.sendMessage(
    {
      type: 'LINKEDIN_TOKENS_EXTRACTED',
      data: {
        tokens: tokens,
        timestamp: timestamp,
        pageUrl: window.location.href,
      },
    },
    (response) => {
      if (response) {
        console.log('Background script response:', response);
      } else {
        console.log('No response from background script');
      }
    }
  );
});

// Listen for extraction errors
document.addEventListener('linkedinTokensExtractionError', (event) => {
  console.error('LinkedIn token extraction error:', event.detail);

  chrome.runtime.sendMessage({
    type: 'LINKEDIN_TOKENS_EXTRACTION_ERROR',
    data: {
      error: event.detail.error,
      timestamp: event.detail.timestamp,
      pageUrl: window.location.href,
    },
  });
});

// Function to manually extract tokens
function extractTokensFromPage() {
  console.log('Manual token extraction initiated');

  // Check if the extraction function is available
  if (typeof window.extractLinkedInTokens === 'function') {
    console.log('Calling extractLinkedInTokens function...');
    window.extractLinkedInTokens();
  } else {
    console.log(
      'extractLinkedInTokens function not available, injecting script...'
    );

    // Inject the token extractor script
    const script = document.createElement('script');
    script.src = chrome.runtime.getURL('linkedinTokenExtractor.js');
    script.onload = () => {
      console.log('Token extractor script loaded, calling extraction...');
      if (typeof window.extractLinkedInTokens === 'function') {
        window.extractLinkedInTokens();
      } else {
        console.error(
          'extractLinkedInTokens function still not available after script injection'
        );
      }
    };
    script.onerror = () => {
      console.error('Failed to load token extractor script');
    };
    document.head.appendChild(script);
  }
}

// Auto-extract tokens if we're on LinkedIn and extension is paired
if (window.location.href.includes('linkedin.com')) {
  console.log('LinkedIn page detected, checking if extension is paired...');

  chrome.runtime.sendMessage(
    {
      action: 'CHECK_PAIRING_STATUS',
    },
    (response) => {
      if (response && response.success && response.isPaired) {
        console.log('Extension is paired, auto-extracting tokens...');
        // Small delay to ensure page is fully loaded
        setTimeout(() => {
          extractTokensFromPage();
        }, 2000);
      } else {
        console.log('Extension not paired, skipping auto-extraction');
      }
    }
  );
}

console.log('LinkedIn Content Script initialization complete');
