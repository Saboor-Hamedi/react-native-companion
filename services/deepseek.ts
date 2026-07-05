import AsyncStorage from '@react-native-async-storage/async-storage';

const DEEPSEEK_API_KEY_STORAGE = '@companion_deepseek_api_key';

export interface DeepSeekGenerateOptions {
  prompt: string;
  tone?: 'Professional' | 'Casual' | 'Academic' | 'Summary';
  apiKey?: string;
  signal?: AbortSignal;
}

export interface DeepSeekResponse {
  title: string;
  content: string;
  tags: string[];
}

/**
 * Save custom DeepSeek API Key to local storage
 */
export async function saveDeepSeekApiKey(key: string): Promise<void> {
  try {
    await AsyncStorage.setItem(DEEPSEEK_API_KEY_STORAGE, key.trim());
  } catch (error) {
    console.error('Failed to save DeepSeek API key:', error);
  }
}

/**
 * Load saved DeepSeek API Key from local storage
 */
export async function loadDeepSeekApiKey(): Promise<string> {
  try {
    const key = await AsyncStorage.getItem(DEEPSEEK_API_KEY_STORAGE);
    return key || '';
  } catch (error) {
    console.error('Failed to load DeepSeek API key:', error);
    return '';
  }
}

/**
 * Generate rich study notes and posts using DeepSeek API (with intelligent local fallback)
 */
export async function generatePostWithDeepSeek(options: DeepSeekGenerateOptions): Promise<DeepSeekResponse> {
  const { prompt, tone = 'Professional', apiKey } = options;
  const cleanPrompt = prompt.trim();

  if (!cleanPrompt) {
    throw new Error('Prompt cannot be empty');
  }

  // Try calling real DeepSeek API if an API key is provided
  const keyToUse = apiKey || (await loadDeepSeekApiKey());

  if (keyToUse && keyToUse.startsWith('sk-')) {
    try {
      const systemPrompt = `You are an expert technical writer and AI study companion. Generate a well-structured, engaging post based on the user's prompt. 
Tone: ${tone}.
Respond strictly in JSON format with three fields:
- "title": A catchy, concise title (max 10 words).
- "content": Detailed markdown formatted content with headers, bullet points, and key takeaways (150-300 words).
- "tags": An array of 3-5 relevant hashtag strings (e.g., ["#AI", "#Tech", "#Learning"]).`;

      const response = await fetch('https://api.deepseek.com/chat/completions', {
        method: 'POST',
        signal: options.signal,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${keyToUse}`,
        },
        body: JSON.stringify({
          model: 'deepseek-chat',
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: cleanPrompt },
          ],
          temperature: 0.7,
          max_tokens: 600,
          response_format: { type: 'json_object' },
        }),
      });

      if (response.ok) {
        const data = await response.json();
        const contentStr = data.choices?.[0]?.message?.content;
        if (contentStr) {
          const parsed = JSON.parse(contentStr);
          return {
            title: parsed.title || `Insights on ${cleanPrompt.slice(0, 30)}...`,
            content: parsed.content || contentStr,
            tags: Array.isArray(parsed.tags) ? parsed.tags : ['#DeepSeekAI', '#StudyNotes', '#Tech'],
          };
        }
      } else {
        console.warn('DeepSeek API returned non-OK status, falling back to simulated generation:', response.status);
      }
    } catch (err) {
      console.warn('Error calling DeepSeek API, using fallback generator:', err);
    }
  }

  // Realistic intelligent fallback generator if no API key or network offline
  await new Promise<void>((resolve, reject) => {
    const timer = setTimeout(resolve, 1400);
    if (options.signal) {
      options.signal.addEventListener('abort', () => {
        clearTimeout(timer);
        const err = new Error('AbortError');
        err.name = 'AbortError';
        reject(err);
      });
    }
  });

  const lowerPrompt = cleanPrompt.toLowerCase();
  let title = `Mastering ${cleanPrompt.charAt(0).toUpperCase() + cleanPrompt.slice(1)}`;
  let tags = ['#DeepSeekAI', '#Learning', '#TechNotes'];
  let content = '';

  if (lowerPrompt.includes('react') || lowerPrompt.includes('hook') || lowerPrompt.includes('native') || lowerPrompt.includes('js')) {
    title = `Pro Tips: Modern React & Native Development`;
    tags = ['#ReactNative', '#JavaScript', '#Frontend', '#Hooks'];
    content = `### Why Modern Architecture Matters

When building high-performance mobile applications, managing state and layout efficiency is critical.

#### 🔥 Key Takeaways:
• **Use Memoization Wisely**: Avoid wrapping every function in \`useCallback\`; only memoize expensive computations or reference-heavy props.
• **Clean Layouts**: Leverage Flexbox and \`SafeAreaInsets\` to ensure UI looks seamless across iOS and Android notch displays.
• **Asynchronous Storage**: Always handle persistence asynchronously without blocking the main rendering thread.

> *"Great code is not just about working functions; it is about maintainability and user experience."*

**Next Step**: Try refactoring a complex component today using custom hooks!`;
  } else if (lowerPrompt.includes('ai') || lowerPrompt.includes('model') || lowerPrompt.includes('deepseek') || lowerPrompt.includes('machine')) {
    title = `The Future of AI: Reasoning & Agentic Systems`;
    tags = ['#ArtificialIntelligence', '#DeepSeek', '#LLMs', '#TechTrends'];
    content = `### The Shift Toward Agentic Workflows

We are moving rapidly from simple question-answering chat models to autonomous, reasoning-oriented AI agents.

#### 🧠 What Makes DeepSeek Stand Out?
• **Deep Reasoning**: Optimized neural architectures that evaluate multi-step logical constraints before synthesizing answers.
• **Efficiency & Precision**: High token density and domain-specific knowledge retrieval.
• **Developer Friendly**: Easily integrates into modern mobile and web ecosystems via clean API specifications.

#### 💡 Actionable Advice
Start experimenting by integrating AI micro-features—like automated study notes or prompt-based form generators—directly into your user workflows!`;
  } else if (lowerPrompt.includes('python') || lowerPrompt.includes('data') || lowerPrompt.includes('code') || lowerPrompt.includes('backend')) {
    title = `Clean Code Practices: Writing Scalable Software`;
    tags = ['#SoftwareEngineering', '#CleanCode', '#Backend', '#BestPractices'];
    content = `### The Rules of Scalable Engineering

Whether writing Python microservices or TypeScript mobile apps, architectural clarity separates good software from great software.

#### 🚀 Core Principles:
1. **Single Responsibility**: Every function and module should have one clear, well-defined purpose.
2. **Robust Validation**: Never trust raw user inputs. Always validate textareas, titles, and edge cases at the UI layer.
3. **Type Safety**: Leverage strict typing to catch runtime errors during compilation.

> *"Any fool can write code that a computer can understand. Good programmers write code that humans can understand."*`;
  } else {
    title = tone === 'Summary' 
      ? `Quick Summary: ${cleanPrompt.slice(0, 28)}...`
      : `Deep Dive into ${cleanPrompt.slice(0, 25)}...`;
    
    tags = ['#DeepSeekAI', '#StudyReflections', '#KnowledgeShare'];
    
    content = `### Exploring ${cleanPrompt}

In today's fast-paced learning environment, structuring our thoughts around **${cleanPrompt}** helps solidify mastery and conceptual understanding.

#### ✨ Core Highlights (${tone} Perspective):
• **Fundamental Concept**: Breaking down complex ideas into manageable, atomic notes accelerates memory retention.
• **Practical Application**: Always pair theoretical knowledge with hands-on coding or real-world experimentation.
• **Continuous Growth**: Consistently tracking progress and publishing daily reflections builds an invaluable knowledge vault over time.

#### 📝 Summary Thought
Take a moment to review this note and apply one key principle to your current project today!`;
  }

  return { title, content, tags };
}
