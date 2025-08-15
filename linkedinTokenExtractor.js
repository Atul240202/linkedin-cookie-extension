// LinkedIn Token Extractor - Injected into LinkedIn pages

(function () {
  'use strict';

  console.log('LinkedIn Token Extractor loaded');

  // Function to extract cookies
  function extractCookies() {
    console.log('Extracting cookies...');

    const cookies = document.cookie
      .split(';')
      .map((cookie) => {
        const [name, value] = cookie.trim().split('=');
        return { name, value: value || '' };
      })
      .filter((cookie) => cookie.name);

    console.log('Raw cookies found:', cookies.length);
    console.log(
      'Cookie names:',
      cookies.map((c) => c.name)
    );

    return cookies;
  }

  // Function to extract localStorage
  function extractLocalStorage() {
    console.log('Extracting localStorage...');

    const localStorageData = {};
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key) {
        localStorageData[key] = localStorage.getItem(key);
      }
    }

    console.log('localStorage keys found:', Object.keys(localStorageData));
    return localStorageData;
  }

  // Function to extract sessionStorage
  function extractSessionStorage() {
    console.log('Extracting sessionStorage...');

    const sessionStorageData = {};
    for (let i = 0; i < sessionStorage.length; i++) {
      const key = sessionStorage.key(i);
      if (key) {
        sessionStorageData[key] = sessionStorage.getItem(key);
      }
    }

    console.log('sessionStorage keys found:', Object.keys(sessionStorageData));
    return sessionStorageData;
  }

  // Function to extract LinkedIn-specific data
  function extractLinkedInData() {
    console.log('Extracting LinkedIn-specific data...');

    const linkedinData = {};

    // Extract CSRF token
    const csrfToken = document
      .querySelector('meta[name="csrf-token"]')
      ?.getAttribute('content');
    if (csrfToken) {
      linkedinData.csrfToken = csrfToken;
      console.log('CSRF token found:', csrfToken);
    }

    // Extract other meta tags
    const metaTags = document.querySelectorAll('meta');
    metaTags.forEach((meta) => {
      const name = meta.getAttribute('name');
      const content = meta.getAttribute('content');
      if (name && content) {
        linkedinData[`meta_${name}`] = content;
      }
    });

    // Extract any LinkedIn-specific scripts
    const scripts = document.querySelectorAll('script');
    scripts.forEach((script) => {
      if (
        script.textContent.includes('linkedin') ||
        script.textContent.includes('IN.')
      ) {
        linkedinData[`script_${script.src || 'inline'}`] =
          script.textContent.substring(0, 200) + '...';
      }
    });

    console.log('LinkedIn-specific data keys:', Object.keys(linkedinData));
    return linkedinData;
  }

  // Function to extract network-related data
  function extractNetworkData() {
    console.log('Extracting network-related data...');

    const networkData = {
      userAgent: navigator.userAgent,
      url: window.location.href,
      referrer: document.referrer,
      timestamp: new Date().toISOString(),
    };

    console.log('Network data extracted:', networkData);
    return networkData;
  }

  // Function to get Chrome cookies (if available)
  async function getChromeCookies() {
    console.log('Attempting to get Chrome cookies...');

    try {
      // This will be handled by the content script
      return new Promise((resolve) => {
        chrome.runtime.sendMessage(
          {
            action: 'getLinkedInCookies',
          },
          (response) => {
            if (response && response.success) {
              console.log('Chrome cookies received:', response.cookies.length);
              resolve(response.cookies);
            } else {
              console.log('Failed to get Chrome cookies:', response?.error);
              resolve([]);
            }
          }
        );
      });
    } catch (error) {
      console.error('Error getting Chrome cookies:', error);
      return [];
    }
  }

  // Main extraction function
  async function extractAllTokens() {
    console.log('Starting comprehensive token extraction...');

    try {
      // Extract basic cookies from document.cookie
      const basicCookies = extractCookies();
      console.log('Basic cookies extracted:', basicCookies.length);

      // Get Chrome cookies (more comprehensive)
      const chromeCookies = await getChromeCookies();
      console.log('Chrome cookies received:', chromeCookies.length);

      // Extract other data
      const localStorageData = extractLocalStorage();
      const sessionStorageData = extractSessionStorage();
      const linkedinData = extractLinkedInData();
      const networkData = extractNetworkData();

      // Combine all data
      const allTokens = {
        cookies: chromeCookies.length > 0 ? chromeCookies : basicCookies,
        localStorage: localStorageData,
        sessionStorage: sessionStorageData,
        linkedinData: linkedinData,
        networkData: networkData,
        meta: {
          extractionTime: new Date().toISOString(),
          pageUrl: window.location.href,
          userAgent: navigator.userAgent,
          totalCookies:
            chromeCookies.length > 0
              ? chromeCookies.length
              : basicCookies.length,
          totalLocalStorage: Object.keys(localStorageData).length,
          totalSessionStorage: Object.keys(sessionStorageData).length,
        },
      };

      console.log('Comprehensive token extraction completed');
      console.log('Total data extracted:', {
        cookies: allTokens.cookies.length,
        localStorageKeys: Object.keys(allTokens.localStorage).length,
        sessionStorageKeys: Object.keys(allTokens.sessionStorage).length,
        linkedinDataKeys: Object.keys(allTokens.linkedinData).length,
      });

      // Dispatch custom event with extracted data
      const event = new CustomEvent('linkedinTokensExtracted', {
        detail: {
          tokens: allTokens,
          timestamp: new Date().toISOString(),
        },
      });

      document.dispatchEvent(event);
      console.log('LinkedIn tokens extraction event dispatched');
    } catch (error) {
      console.error('Error during token extraction:', error);

      // Dispatch error event
      const errorEvent = new CustomEvent('linkedinTokensExtractionError', {
        detail: {
          error: error.message,
          timestamp: new Date().toISOString(),
        },
      });

      document.dispatchEvent(errorEvent);
    }
  }

  // Auto-extract if extension is paired
  if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.id) {
    console.log('Extension context detected, checking if paired...');

    chrome.runtime.sendMessage(
      {
        action: 'CHECK_PAIRING_STATUS',
      },
      (response) => {
        if (response && response.success && response.isPaired) {
          console.log('Extension is paired, auto-extracting tokens...');
          setTimeout(extractAllTokens, 1000); // Small delay to ensure page is fully loaded
        } else {
          console.log('Extension not paired, skipping auto-extraction');
        }
      }
    );
  } else {
    console.log('Not in extension context, manual extraction only');
  }

  // Make extraction function globally available
  window.extractLinkedInTokens = extractAllTokens;

  console.log('LinkedIn Token Extractor initialization complete');
})();
