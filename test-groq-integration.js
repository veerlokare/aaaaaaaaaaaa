/**
 * Test Script: Groq AI Integration
 * 
 * Run this in browser console to verify Groq connection
 * or use Node.js with fetch polyfill
 */

(async function testGroqIntegration() {
  console.log('🧪 Testing Groq AI Integration...\n');

  const SUPABASE_URL = 'https://fvfzsgzijyczctkhowth.supabase.co';
  const PUBLISHABLE_KEY = 'sb_publishable_Xzeh0VkMhML8QYtu5KV4iw_6J2PwxY-';
  const ENDPOINT = `${SUPABASE_URL}/functions/v1/ai-proxy`;

  // Test payload
  const payload = {
    prompt: 'Summarize the application metrics in one sentence',
    provider: 'groq',
    context: {
      appName: 'ProjectName',
      totalRecords: 6,
      avgScore: 92.1,
      avgLatencyMs: 36,
      completionRate: 50,
      statusCounts: { 'High Priority': 1, 'In Progress': 2, 'Completed': 2, 'Needs Review': 1 }
    }
  };

  console.log('📤 Sending request to:', ENDPOINT);
  console.log('📦 Payload:', JSON.stringify(payload, null, 2));
  console.log('🔑 Using publishable key:', PUBLISHABLE_KEY.slice(0, 20) + '...\n');

  try {
    const startTime = Date.now();
    
    const response = await fetch(ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'apikey': PUBLISHABLE_KEY
      },
      body: JSON.stringify(payload)
    });

    const latency = Date.now() - startTime;
    const data = await response.json();

    console.log('⏱️  Response time:', latency + 'ms');
    console.log('📊 Status:', response.status, response.statusText);
    console.log('📥 Response:', JSON.stringify(data, null, 2));

    if (response.ok && data.reply && data.source === 'groq') {
      console.log('\n✅ SUCCESS: Groq AI is working!');
      console.log('💬 AI Reply:', data.reply);
      console.log('🎯 Source:', data.source);
      return { success: true, data };
    } else if (response.status === 503 && data.source === 'local') {
      console.log('\n⚠️  Cloud AI disabled (AI_ENABLED=false)');
      console.log('💡 Enable it in Supabase Edge Function secrets');
      return { success: false, error: 'disabled', data };
    } else if (response.status === 429) {
      console.log('\n⏸️  Budget limit reached or not configured');
      console.log('💡 Check ai_budget table and ensure enabled=true');
      return { success: false, error: 'budget', data };
    } else if (response.status === 401) {
      console.log('\n🔐 Authentication error');
      console.log('💡 Verify AI_PUBLIC_KEY matches publishable key');
      return { success: false, error: 'auth', data };
    } else if (response.status === 502) {
      console.log('\n🔌 Groq API unavailable or credentials invalid');
      console.log('💡 Check GROQ_API_KEY and GROQ_MODEL in Edge Function secrets');
      return { success: false, error: 'upstream', data };
    } else {
      console.log('\n❌ UNEXPECTED RESPONSE');
      console.log('💡 Check Edge Function logs in Supabase Dashboard');
      return { success: false, error: 'unknown', data };
    }
  } catch (error) {
    console.log('\n💥 REQUEST FAILED');
    console.log('Error:', error.message);
    console.log('\n💡 Troubleshooting:');
    console.log('  1. Verify Edge Function is deployed: supabase functions list');
    console.log('  2. Check network connectivity');
    console.log('  3. Verify CORS settings (should be automatic)');
    console.log('  4. Check Edge Function logs');
    return { success: false, error: 'network', message: error.message };
  }
})();

// Test the full AppEngine.askAI flow (if running in browser with app loaded)
if (typeof window !== 'undefined' && window.AppEngine) {
  console.log('\n\n🎭 Testing Full AppEngine.askAI Flow...\n');
  
  window.AppEngine.askAI('What are my top performing items?', 'groq')
    .then(response => {
      console.log('✅ AppEngine.askAI test complete');
      console.log('📥 Reply:', response.reply);
      console.log('🎯 Source:', response.source);
      console.log('🔄 Fallback used:', response.fallbackUsed);
      
      if (response.source === 'groq' && !response.fallbackUsed) {
        console.log('\n🎉 PERFECT! Groq is fully integrated and working!');
      } else if (response.source === 'local' || response.fallbackUsed) {
        console.log('\n⚠️  Fell back to Local Assistant');
        console.log('💡 Check deployment steps in GROQ_DEPLOYMENT.md');
      }
    })
    .catch(error => {
      console.log('❌ AppEngine.askAI test failed:', error.message);
    });
}

/**
 * EXPECTED SUCCESS OUTPUT:
 * 
 * 🧪 Testing Groq AI Integration...
 * 
 * 📤 Sending request to: https://fvfzsgzijyczctkhowth.supabase.co/functions/v1/ai-proxy
 * 📦 Payload: { prompt: "...", provider: "groq", context: {...} }
 * 🔑 Using publishable key: sb_publishable_Xzeh...
 * 
 * ⏱️  Response time: 847ms
 * 📊 Status: 200 OK
 * 📥 Response: { reply: "...", source: "groq" }
 * 
 * ✅ SUCCESS: Groq AI is working!
 * 💬 AI Reply: The application tracks 6 items with an average score of 92.1%...
 * 🎯 Source: groq
 */
