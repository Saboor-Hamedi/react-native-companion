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
      const isPaidPrompt = cleanPrompt.toLowerCase().includes('paid') || cleanPrompt.toLowerCase().includes('premium') || cleanPrompt.toLowerCase().includes('exclusive');
      const contentLength = isPaidPrompt ? '600-800 words with multiple sections, step-by-step instructions, and detailed explanations' : '150-300 words';
      const systemPrompt = `You are an expert writer and educator. Generate a well-structured, engaging post based on the user's prompt.
Tone: ${tone}. Use natural, human language. Avoid robotic or generic phrasing.
Respond strictly in JSON format with three fields:
- "title": A catchy, concise title (max 10 words).
- "content": ${contentLength}. Use markdown with headers (##), bullet points, and clear sections. If the user asks for a paid or premium post, write a complete guide with step-by-step instructions covering everything from basics to advanced concepts.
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
          max_tokens: isPaidPrompt ? 2000 : 600,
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
  const isPaid = lowerPrompt.includes('paid') || lowerPrompt.includes('premium') || lowerPrompt.includes('exclusive');
  const isLong = cleanPrompt.split(/\s+/).length > 15;
  const wordCount = isPaid ? 500 : isLong ? 300 : 150;

  let title = `Understanding ${cleanPrompt.slice(0, 40)}`;
  let tags = ['#DeepSeekAI', '#Learning', '#TechNotes'];
  let content = '';

  const longIntro = `When we take the time to deeply explore ${cleanPrompt}, we uncover layers of insight that go far beyond surface-level understanding. This post is designed to walk you through every step, from the foundational concepts to advanced applications, so you can build real mastery.`;

  const paidSections = `## What You Will Learn

This comprehensive guide covers everything you need to know about ${cleanPrompt}. By the end of this post, you will have a complete understanding of the subject and practical skills you can apply immediately.

## Step 1: Understanding the Basics

Before diving into advanced concepts, it is important to establish a solid foundation. Start by identifying the core principles that define ${cleanPrompt}. Ask yourself: what problem does this solve, and why does it matter?

Take time to research and gather resources from reliable sources. Make notes of key terms and concepts that appear frequently. Building a strong vocabulary around the topic will make it easier to grasp more complex ideas later.

## Step 2: Building Practical Knowledge

Theory alone is not enough. To truly understand ${cleanPrompt}, you need to apply what you learn in real-world scenarios.

Start with small, manageable exercises that reinforce the concepts. As you gain confidence, gradually increase the complexity of your projects. Keep a journal of your progress, noting what worked well and what challenged you.

## Step 3: Advanced Techniques and Best Practices

Once you have mastered the basics, it is time to explore advanced techniques. This is where you can develop your unique approach and style.

Study how experts in the field approach ${cleanPrompt}. Look for patterns in their workflows and decision-making processes. Adapt these techniques to fit your own needs and circumstances.

## Step 4: Sharing Your Knowledge

One of the best ways to solidify your understanding is to teach others. Write about your experiences, create tutorials, or mentor someone who is just starting out.

Sharing your knowledge not only helps others but also reveals gaps in your own understanding that you can address. It is a powerful way to continue growing.

## Final Thoughts

Mastering ${cleanPrompt} is a journey, not a destination. Stay curious, keep practicing, and never stop learning. The effort you invest today will pay dividends in the future.`;

  if (lowerPrompt.includes('react') || lowerPrompt.includes('hook') || lowerPrompt.includes('native') || lowerPrompt.includes('js')) {
    title = isPaid ? 'Complete Guide to Modern React and React Native Development' : 'Pro Tips for Modern React and React Native Development';
    tags = ['#ReactNative', '#JavaScript', '#Frontend', '#Hooks'];
    content = isPaid ? `## Introduction

React and React Native have transformed the way we build modern applications. Whether you are developing for the web or mobile, understanding the core principles of these frameworks is essential for creating high-quality, performant software.

${paidSections}` : `## Why Modern Architecture Matters

When building high-performance mobile applications, managing state and layout efficiency is critical.

## Key Takeaways

- **Use Memoization Wisely**: Avoid wrapping every function in \`useCallback\`; only memoize expensive computations or reference-heavy props.
- **Clean Layouts**: Leverage Flexbox and safe area insets to ensure UI looks seamless across iOS and Android.
- **Asynchronous Storage**: Always handle persistence asynchronously without blocking the main rendering thread.

## Next Steps

Try refactoring a complex component today using custom hooks. Start with one component at a time and gradually improve your codebase.`;
  } else if (lowerPrompt.includes('ai') || lowerPrompt.includes('model') || lowerPrompt.includes('deepseek') || lowerPrompt.includes('machine')) {
    title = isPaid ? 'Artificial Intelligence Explained: A Complete Step-by-Step Guide' : 'The Future of AI: Reasoning and Agentic Systems';
    tags = ['#ArtificialIntelligence', '#DeepSeek', '#LLMs', '#TechTrends'];
    content = isPaid ? `## Introduction

Artificial intelligence is reshaping every industry, from healthcare to education to software development. Understanding how AI works and how to leverage it effectively is one of the most valuable skills you can develop today.

${paidSections}` : `## The Shift Toward Agentic Workflows

We are moving rapidly from simple question-answering chat models to autonomous, reasoning-oriented AI agents.

## What Makes DeepSeek Stand Out?

- **Deep Reasoning**: Optimized architectures that evaluate multi-step constraints before synthesizing answers.
- **Efficiency and Precision**: High token density and domain-specific knowledge retrieval.
- **Developer Friendly**: Easily integrates into modern ecosystems via clean API specifications.

## Actionable Advice

Start experimenting by integrating AI micro-features directly into your user workflows.`;
  } else if (lowerPrompt.includes('python') || lowerPrompt.includes('data') || lowerPrompt.includes('code') || lowerPrompt.includes('backend')) {
    title = isPaid ? 'Complete Guide to Writing Clean, Scalable Software' : 'Clean Code Practices for Writing Scalable Software';
    tags = ['#SoftwareEngineering', '#CleanCode', '#Backend', '#BestPractices'];
    content = isPaid ? `## Introduction

Writing clean, maintainable code is a skill that separates great engineers from average ones. This guide will walk you through the principles and practices that will help you build software that stands the test of time.

${paidSections}` : `## The Rules of Scalable Engineering

Whether writing Python microservices or TypeScript mobile apps, architectural clarity separates good software from great software.

## Core Principles

1. **Single Responsibility**: Every function and module should have one clear purpose.
2. **Robust Validation**: Never trust raw user inputs. Always validate at the UI layer.
3. **Type Safety**: Leverage strict typing to catch runtime errors during compilation.

## Final Thought

Any fool can write code that a computer can understand. Good programmers write code that humans can understand.`;
  } else if (lowerPrompt.includes('language') || lowerPrompt.includes('spanish') || lowerPrompt.includes('french') || lowerPrompt.includes('learn')) {
    title = isPaid ? 'Complete Guide to Learning a New Language Effectively' : 'Tips for Learning a New Language';
    tags = ['#LanguageLearning', '#Education', '#StudyTips', '#PersonalGrowth'];
    content = isPaid ? `## Introduction

Learning a new language opens doors to new cultures, perspectives, and opportunities. Whether you are learning Spanish, French, or any other language, having a structured approach makes all the difference.

${paidSections}` : `## How to Make Progress Every Day

Consistency matters more than intensity. Studying for twenty minutes every day will take you further than studying for three hours once a week.

## Practical Tips

- **Immerse Yourself**: Listen to music, watch shows, and read in your target language.
- **Speak from Day One**: Even if you make mistakes, speaking builds confidence and fluency.
- **Use Spaced Repetition**: Review vocabulary at increasing intervals to move it into long-term memory.

## Stay Motivated

Set small, achievable goals and celebrate each milestone. Language learning is a marathon, not a sprint.`;
  } else {
    const isQuestion = lowerPrompt.includes('what') || lowerPrompt.includes('how') || lowerPrompt.includes('why') || lowerPrompt.includes('explain');
    title = isPaid ? `Complete Guide: ${cleanPrompt.slice(0, 50)}` : isQuestion ? `${cleanPrompt.slice(0, 45)}` : `Exploring ${cleanPrompt.slice(0, 35)}`;
    tags = ['#DeepSeekAI', '#StudyNotes', '#KnowledgeShare'];
    content = isPaid ? `## Introduction

${longIntro}

${paidSections}` : `## Exploring ${cleanPrompt}

In today's fast-paced learning environment, taking the time to understand a topic deeply helps solidify mastery and build lasting knowledge.

## Key Points

- **Start with the fundamentals**: Break down complex ideas into manageable pieces. Understanding the basics creates a strong foundation for advanced learning.
- **Practice actively**: Reading is not enough. Apply what you learn through exercises, projects, or teaching others.
- **Review and reflect**: Regularly revisit what you have learned. Reflection helps move knowledge from short-term to long-term memory.

## Summary

Take a moment to review these notes and apply one key principle to your current project or study session today. Small steps lead to big results over time.`;
  }

  return { title, content, tags };
}
