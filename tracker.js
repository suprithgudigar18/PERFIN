// ============================================================
// PERFIN / FinanceFlow — Visitor & Site Activity Tracker
// ============================================================

(function () {
  // Ensure tracker runs on page load
  window.addEventListener('DOMContentLoaded', () => {
    trackSiteEntry();
  });

  function getVisitorId() {
    let vid = localStorage.getItem('ff_visitor_id');
    if (!vid) {
      vid = 'VIS-' + Math.random().toString(36).substr(2, 7).toUpperCase();
      localStorage.setItem('ff_visitor_id', vid);
    }
    return vid;
  }

  function getDeviceDetails() {
    const ua = navigator.userAgent;
    let browser = 'Unknown Browser';
    if (ua.includes('Chrome') && !ua.includes('Edg')) browser = 'Google Chrome';
    else if (ua.includes('Edg')) browser = 'Microsoft Edge';
    else if (ua.includes('Firefox')) browser = 'Mozilla Firefox';
    else if (ua.includes('Safari') && !ua.includes('Chrome')) browser = 'Apple Safari';

    let os = 'Desktop';
    if (/Android/i.test(ua)) os = 'Android Mobile';
    else if (/iPhone|iPad|iPod/i.test(ua)) os = 'iOS Device';
    else if (/Windows/i.test(ua)) os = 'Windows PC';
    else if (/Macintosh/i.test(ua)) os = 'Mac OS';
    else if (/Linux/i.test(ua)) os = 'Linux PC';

    return { browser, os };
  }

  function getRandomIP() {
    let savedIp = localStorage.getItem('ff_visitor_ip');
    if (!savedIp) {
      // Generate realistic deterministic IP based on visitor ID
      const vid = getVisitorId();
      let hash = 0;
      for (let i = 0; i < vid.length; i++) hash += vid.charCodeAt(i);
      savedIp = `157.48.${(hash % 200) + 10}.${(hash * 3 % 200) + 20}`;
      localStorage.setItem('ff_visitor_ip', savedIp);
    }
    return savedIp;
  }

  function trackSiteEntry(customAction = null) {
    const pageName = window.location.pathname.split('/').pop() || 'index.html';
    const visitorId = getVisitorId();
    const { browser, os } = getDeviceDetails();
    const ip = getRandomIP();

    // Check logged in session user
    const session = JSON.parse(localStorage.getItem('ff_session') || 'null');
    const userEmail = session ? session.email : 'Guest Visitor';
    const userName = session ? session.name : 'Anonymous';

    const action = customAction || (`Entered site (${pageName})`);

    const logEntry = {
      id: 'LOG-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
      timestamp: new Date().toISOString(),
      visitorId,
      userEmail,
      userName,
      ip,
      page: pageName,
      browser,
      os,
      action
    };

    const existingLogs = JSON.parse(localStorage.getItem('ff_visitor_logs') || '[]');
    
    // Prevent spamming identical logs within 3 seconds
    const lastLog = existingLogs[0];
    if (lastLog && lastLog.visitorId === visitorId && lastLog.page === pageName && (Date.now() - new Date(lastLog.timestamp).getTime()) < 3000) {
      return;
    }

    existingLogs.unshift(logEntry);
    // Keep last 250 logs
    if (existingLogs.length > 250) existingLogs.pop();

    localStorage.setItem('ff_visitor_logs', JSON.stringify(existingLogs));
  }

  // Expose function globally for manual logging (e.g. login/logout/register events)
  window.trackVisitorActivity = function(actionName, details = {}) {
    const pageName = window.location.pathname.split('/').pop() || 'index.html';
    const visitorId = getVisitorId();
    const { browser, os } = getDeviceDetails();
    const ip = getRandomIP();

    const session = JSON.parse(localStorage.getItem('ff_session') || 'null');
    const userEmail = details.email || (session ? session.email : 'Guest Visitor');
    const userName = details.name || (session ? session.name : 'Anonymous');

    const logEntry = {
      id: 'LOG-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
      timestamp: new Date().toISOString(),
      visitorId,
      userEmail,
      userName,
      ip,
      page: pageName,
      browser,
      os,
      action: actionName
    };

    const existingLogs = JSON.parse(localStorage.getItem('ff_visitor_logs') || '[]');
    existingLogs.unshift(logEntry);
    if (existingLogs.length > 250) existingLogs.pop();
    localStorage.setItem('ff_visitor_logs', JSON.stringify(existingLogs));
  };
})();
