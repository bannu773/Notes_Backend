// Script to seed sample web notes into the database
// Run with: npx ts-node src/scripts/seedWebNotes.ts

import dotenv from 'dotenv';
dotenv.config();

import mongoose from 'mongoose';
import { WebNote } from '../models/WebNote';

const sampleWebNote = {
  title: "Remove Duplicate Elements in Array",
  description: "Interactive visualization showing how to remove duplicate elements from an array using different methods in JavaScript",
  category: "JavaScript",
  tags: ["array", "javascript", "algorithm", "duplicates", "set"],
  isRevision: true,
  priority: "high" as const,
  type: "webnote",
  htmlContent: `
<div class="container">
  <h1>🔄 Remove Duplicates from Array</h1>
  <p class="subtitle">Watch how duplicate elements are removed step by step!</p>
  
  <div class="section">
    <h2>Original Array</h2>
    <div id="originalArray" class="array-container"></div>
  </div>
  
  <div class="controls">
    <button id="methodSet" class="btn btn-primary">Using Set</button>
    <button id="methodFilter" class="btn btn-secondary">Using Filter</button>
    <button id="methodReduce" class="btn btn-accent">Using Reduce</button>
    <button id="resetBtn" class="btn btn-reset">Reset</button>
  </div>
  
  <div class="section">
    <h2>Result Array</h2>
    <div id="resultArray" class="array-container"></div>
  </div>
  
  <div class="code-section">
    <h2>📝 Code</h2>
    <pre id="codeDisplay" class="code-block"></pre>
  </div>
  
  <div class="explanation" id="explanation">
    <h3>How it works:</h3>
    <p id="explanationText">Click a method above to see the animation!</p>
  </div>
</div>
`,
  cssContent: `
* {
  box-sizing: border-box;
}

body {
  font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  min-height: 100vh;
  margin: 0;
  padding: 20px;
}

.container {
  max-width: 800px;
  margin: 0 auto;
  background: white;
  border-radius: 20px;
  padding: 30px;
  box-shadow: 0 20px 60px rgba(0,0,0,0.3);
}

h1 {
  text-align: center;
  color: #333;
  margin-bottom: 5px;
}

.subtitle {
  text-align: center;
  color: #666;
  margin-bottom: 30px;
}

h2 {
  color: #555;
  margin-bottom: 15px;
  font-size: 1.1rem;
}

.section {
  margin: 25px 0;
}

.array-container {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  min-height: 60px;
  padding: 15px;
  background: #f8f9fa;
  border-radius: 12px;
  border: 2px dashed #ddd;
}

.array-item {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 50px;
  height: 50px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  font-weight: bold;
  font-size: 1.2rem;
  border-radius: 10px;
  transition: all 0.3s ease;
  animation: slideIn 0.3s ease;
}

.array-item.duplicate {
  background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%);
}

.array-item.removing {
  animation: shake 0.5s ease, fadeOut 0.5s ease forwards;
  animation-delay: 0s, 0.3s;
}

.array-item.keeping {
  animation: pulse 0.5s ease;
  background: linear-gradient(135deg, #11998e 0%, #38ef7d 100%);
}

@keyframes slideIn {
  from {
    opacity: 0;
    transform: translateY(-20px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@keyframes shake {
  0%, 100% { transform: translateX(0); }
  25% { transform: translateX(-5px); }
  75% { transform: translateX(5px); }
}

@keyframes fadeOut {
  to {
    opacity: 0;
    transform: scale(0.5);
  }
}

@keyframes pulse {
  0%, 100% { transform: scale(1); }
  50% { transform: scale(1.1); }
}

.controls {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  justify-content: center;
  margin: 25px 0;
}

.btn {
  padding: 12px 24px;
  border: none;
  border-radius: 8px;
  font-weight: bold;
  cursor: pointer;
  transition: all 0.3s ease;
  font-size: 0.9rem;
}

.btn:hover {
  transform: translateY(-2px);
  box-shadow: 0 5px 20px rgba(0,0,0,0.2);
}

.btn-primary {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
}

.btn-secondary {
  background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%);
  color: white;
}

.btn-accent {
  background: linear-gradient(135deg, #11998e 0%, #38ef7d 100%);
  color: white;
}

.btn-reset {
  background: #6c757d;
  color: white;
}

.code-section {
  margin-top: 30px;
}

.code-block {
  background: #2d3748;
  color: #e2e8f0;
  padding: 20px;
  border-radius: 12px;
  overflow-x: auto;
  font-family: 'Fira Code', 'Consolas', monospace;
  font-size: 0.9rem;
  line-height: 1.6;
}

.explanation {
  margin-top: 25px;
  padding: 20px;
  background: linear-gradient(135deg, #e0c3fc 0%, #8ec5fc 100%);
  border-radius: 12px;
}

.explanation h3 {
  margin-top: 0;
  color: #333;
}

.explanation p {
  color: #444;
  margin-bottom: 0;
  line-height: 1.6;
}
`,
  jsContent: `
const originalArr = [1, 2, 3, 2, 4, 3, 5, 1, 6, 4, 7, 2];

const codeSamples = {
  set: \`// Using Set - Most concise method
const arr = [1, 2, 3, 2, 4, 3, 5, 1, 6, 4, 7, 2];
const unique = [...new Set(arr)];
// Result: [1, 2, 3, 4, 5, 6, 7]

// Time Complexity: O(n)
// Space Complexity: O(n)\`,

  filter: \`// Using filter with indexOf
const arr = [1, 2, 3, 2, 4, 3, 5, 1, 6, 4, 7, 2];
const unique = arr.filter((item, index) => 
  arr.indexOf(item) === index
);
// Result: [1, 2, 3, 4, 5, 6, 7]

// Time Complexity: O(n²)
// Space Complexity: O(n)\`,

  reduce: \`// Using reduce
const arr = [1, 2, 3, 2, 4, 3, 5, 1, 6, 4, 7, 2];
const unique = arr.reduce((acc, curr) => {
  if (!acc.includes(curr)) {
    acc.push(curr);
  }
  return acc;
}, []);
// Result: [1, 2, 3, 4, 5, 6, 7]

// Time Complexity: O(n²)
// Space Complexity: O(n)\`
};

const explanations = {
  set: "Set automatically removes duplicates because it only stores unique values. We spread it back into an array using [...]. This is the fastest method with O(n) time complexity!",
  filter: "Filter keeps only elements where their first occurrence index matches current index. Duplicates have different indexes, so they're filtered out.",
  reduce: "Reduce builds a new array by checking if each element already exists. If not, it adds it. Simple but slower for large arrays."
};

function renderArray(container, arr, highlightDuplicates = false) {
  container.innerHTML = '';
  const seen = new Set();
  
  arr.forEach((num, i) => {
    const item = document.createElement('div');
    item.className = 'array-item';
    item.textContent = num;
    item.style.animationDelay = i * 0.05 + 's';
    
    if (highlightDuplicates && seen.has(num)) {
      item.classList.add('duplicate');
    }
    seen.add(num);
    
    container.appendChild(item);
  });
}

async function animateRemoval(method) {
  const resultContainer = document.getElementById('resultArray');
  const codeDisplay = document.getElementById('codeDisplay');
  const explanationText = document.getElementById('explanationText');
  
  resultContainer.innerHTML = '';
  codeDisplay.textContent = codeSamples[method];
  explanationText.textContent = explanations[method];
  
  const seen = new Set();
  const result = [];
  
  for (let i = 0; i < originalArr.length; i++) {
    const num = originalArr[i];
    const originalItems = document.querySelectorAll('#originalArray .array-item');
    
    // Highlight current item
    originalItems[i].style.transform = 'scale(1.2)';
    originalItems[i].style.boxShadow = '0 0 20px rgba(102, 126, 234, 0.8)';
    
    await new Promise(r => setTimeout(r, 300));
    
    if (!seen.has(num)) {
      seen.add(num);
      result.push(num);
      
      // Add to result with animation
      const item = document.createElement('div');
      item.className = 'array-item keeping';
      item.textContent = num;
      resultContainer.appendChild(item);
    } else {
      // Show it's a duplicate
      originalItems[i].classList.add('duplicate');
    }
    
    originalItems[i].style.transform = '';
    originalItems[i].style.boxShadow = '';
    
    await new Promise(r => setTimeout(r, 200));
  }
}

function reset() {
  renderArray(document.getElementById('originalArray'), originalArr, true);
  document.getElementById('resultArray').innerHTML = '';
  document.getElementById('codeDisplay').textContent = '// Click a method to see the code';
  document.getElementById('explanationText').textContent = 'Click a method above to see the animation!';
}

// Initialize
renderArray(document.getElementById('originalArray'), originalArr, true);
document.getElementById('codeDisplay').textContent = '// Click a method to see the code';

// Event listeners
document.getElementById('methodSet').addEventListener('click', () => {
  reset();
  setTimeout(() => animateRemoval('set'), 100);
});

document.getElementById('methodFilter').addEventListener('click', () => {
  reset();
  setTimeout(() => animateRemoval('filter'), 100);
});

document.getElementById('methodReduce').addEventListener('click', () => {
  reset();
  setTimeout(() => animateRemoval('reduce'), 100);
});

document.getElementById('resetBtn').addEventListener('click', reset);
`
};

async function seedWebNotes() {
  try {
    const mongoUri = process.env.MONGODB_URI;
    if (!mongoUri) {
      throw new Error('MONGODB_URI not found in environment variables');
    }

    console.log('Connecting to MongoDB...');
    await mongoose.connect(mongoUri);
    console.log('Connected to MongoDB');

    // Check if sample already exists
    const existing = await WebNote.findOne({ title: sampleWebNote.title });
    if (existing) {
      console.log('Sample web note already exists, updating...');
      await WebNote.findByIdAndUpdate(existing._id, sampleWebNote);
      console.log('Sample web note updated successfully!');
    } else {
      console.log('Creating sample web note...');
      const webNote = new WebNote(sampleWebNote);
      await webNote.save();
      console.log('Sample web note created successfully!');
    }

    console.log('Seeding complete!');
  } catch (error) {
    console.error('Error seeding web notes:', error);
  } finally {
    await mongoose.disconnect();
    console.log('Disconnected from MongoDB');
  }
}

seedWebNotes();
