const API_URL = 'https://script.google.com/macros/s/AKfycbwkFzNJO0VmSXzz8HPxm8cVQgwp2ebFFCo_T5bz1--K7Q2V5UVNsP6rp-MG96ksEOf5/exec';

const chatForm = document.getElementById('chat-form');
const userInput = document.getElementById('user-input');
const chatMessages = document.getElementById('chat-messages');
const typingIndicator = document.getElementById('typing-indicator');
const clearBtn = document.getElementById('clear-chat');

// Memory Configuration
const MAX_HISTORY = 10; // Keep last 10 messages (5 turns)
let chatHistory = JSON.parse(localStorage.getItem('chat_history')) || [];

function saveHistory() {
    // Only save the most recent MAX_HISTORY messages
    if (chatHistory.length > MAX_HISTORY) {
        chatHistory = chatHistory.slice(-MAX_HISTORY);
    }
    localStorage.setItem('chat_history', JSON.stringify(chatHistory));
}

function addMessage(role, content, save = true) {
    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${role}`;
    messageDiv.innerText = content;
    chatMessages.appendChild(messageDiv);
    chatMessages.scrollTop = chatMessages.scrollHeight;

    if (save && role !== 'system') {
        // This is handled in the sendMessage function for better control
    }
}

function showTyping() {
    typingIndicator.style.display = 'flex';
    chatMessages.scrollTop = chatMessages.scrollHeight;
}

function hideTyping() {
    typingIndicator.style.display = 'none';
}

async function sendMessage(message) {
    // 1. Add user message to UI
    addMessage('user', message);

    // 2. Update memory
    chatHistory.push({ role: 'user', content: message });
    saveHistory(); // Ensure it doesn't exceed 10

    // Clear input
    userInput.value = '';

    // Show bot is thinking
    showTyping();

    try {
        // 3. Prepare payload with context (last 10 messages)
        const body = {
            history: chatHistory
        };

        const response = await fetch(API_URL, {
            method: 'POST',
            mode: 'cors',
            headers: {
                'Content-Type': 'text/plain;charset=utf-8',
            },
            body: JSON.stringify(body)
        });

        if (!response.ok) throw new Error('Network response error');

        const data = await response.json();
        if (data.error) throw new Error(data.error.message || 'API Error');

        // Extract bot response
        const botMessage = data.choices[0].message.content;

        hideTyping();

        // 4. Add bot response to UI
        addMessage('bot', botMessage);

        // 5. Update memory with bot response
        chatHistory.push({ role: 'assistant', content: botMessage });
        saveHistory();

    } catch (error) {
        console.error('Error:', error);
        hideTyping();
        addMessage('bot', 'ขออภัยครับ ระบบหน่วยความจำหรือการเชื่อมต่อขัดข้อง กรุณาลองใหม่ครับ');
    }
}

// Clear Memory Feature
clearBtn.addEventListener('click', () => {
    if (confirm('คุณต้องการล้างประวัติการสนทนาทั้งหมดใช่หรือไม่?')) {
        chatHistory = [];
        localStorage.removeItem('chat_history');
        // Clear UI but keep welcome message
        chatMessages.innerHTML = `
            <div class="message bot">
                ประวัติการสนทนาถูกล้างแล้วครับ ยินดีต้อนรับกลับมาครับ มีอะไรให้ผมช่วยดูแลใหม่ไหมครับ?
            </div>
        `;
    }
});

chatForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const message = userInput.value.trim();
    if (message) {
        sendMessage(message);
    }
});

// Clear history from memory on startup to ensure a fresh session
window.onload = () => {
    chatHistory = [];
    localStorage.removeItem('chat_history');
    userInput.focus();
};