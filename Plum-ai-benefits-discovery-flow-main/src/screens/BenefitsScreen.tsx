import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, CheckCircle2 } from 'lucide-react';
import { useAppState } from '../context/AppContext';
import { generateActionPlan } from '../services/aiService';
import type { Benefit } from '../data/benefitsData';
import type { BenefitCategory } from '../services/aiService';
import './BenefitsScreen.css';

interface AIBenefitRecommendation {
    title: string;
    description: string;
    coverage: string;
    features: string[];
}

const STATIC_BENEFIT_TITLES = new Set([
    'Comprehensive Dental Care',
    'Orthodontic Care',
    'Emergency Dental',
    'Therapy & Counseling',
    'Wellness Programs',
    '24/7 Crisis Support',
    'Eye Exams & Glasses',
    'Contact Lenses',
    'LASIK Surgery',
    'General Consultations',
    'Diagnostic Tests',
    'Prescription Medications',
    'Preventive Care',
]);

const categoryIconMap: Record<BenefitCategory, string> = {
    Dental: '🦷',
    'Mental Health': '🧠',
    Vision: '👁️',
    OPD: '🏥',
    Unknown: '🏥',
};

const categoryColorMap: Record<BenefitCategory, string> = {
    Dental: 'var(--health-dental)',
    'Mental Health': 'var(--health-mental)',
    Vision: 'var(--health-vision)',
    OPD: 'var(--health-opd)',
    Unknown: 'var(--health-opd)',
};

async function fetchAIBenefits(userInput: string, category: BenefitCategory): Promise<AIBenefitRecommendation[]> {
    const apiKey = import.meta.env.VITE_GEMINI_API_KEY;
    if (!apiKey) {
        throw new Error('Missing Gemini API key');
    }

    const prompt = `You are a healthcare benefits assistant.
Return EXACTLY 4 recommended employee benefits for this user query.

User query: "${userInput}"
Category: "${category}"

Return valid JSON only in this exact shape:
{
  "benefits": [
    {
      "title": "string",
      "description": "string",
      "coverage": "string",
      "features": ["string", "string", "string"]
    }
  ]
}

Rules:
- Keep title concise (3-6 words)
- description max 2 sentences
- coverage should look like a policy label
- features array must have exactly 3 short strings
- Do NOT use these exact titles: ${Array.from(STATIC_BENEFIT_TITLES).join(', ')}
- No markdown, no extra text`;

    const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
        {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                contents: [{ parts: [{ text: prompt }] }],
            }),
        }
    );

    if (!response.ok) {
        throw new Error(`Gemini request failed: ${response.status}`);
    }

    const data = await response.json();
    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim?.() ?? '';

    if (!rawText) {
        throw new Error('Empty AI response');
    }

    const cleanedText = rawText
        .replace(/^```json\s*/i, '')
        .replace(/^```\s*/i, '')
        .replace(/\s*```$/, '');

    const parsed = JSON.parse(cleanedText);
    const benefits = parsed?.benefits;

    if (!Array.isArray(benefits) || benefits.length === 0) {
        throw new Error('Invalid AI payload');
    }

    const filteredBenefits = benefits.filter((item: any) => {
        const title = String(item?.title ?? '').trim();
        return title && !STATIC_BENEFIT_TITLES.has(title);
    });

    if (filteredBenefits.length === 0) {
        throw new Error('AI returned only static catalog titles');
    }

    return filteredBenefits.slice(0, 4).map((item: any) => ({
        title: String(item?.title ?? 'Recommended Benefit'),
        description: String(item?.description ?? 'Personalized recommendation'),
        coverage: String(item?.coverage ?? 'As per policy'),
        features: Array.isArray(item?.features)
            ? item.features.slice(0, 3).map((feature: any) => String(feature))
            : ['Check eligibility', 'Consult provider', 'Submit claim'],
    }));
}

const BenefitsScreen: React.FC = () => {
    const navigate = useNavigate();
    const { category, userInput, setSelectedBenefit, setActionPlan, reset } = useAppState();
    const [benefits, setBenefits] = useState<Benefit[]>([]);
    const [isLoadingBenefits, setIsLoadingBenefits] = useState(true);
    const [isGenerating, setIsGenerating] = useState(false);
    const [benefitsError, setBenefitsError] = useState<string | null>(null);

    useEffect(() => {
        if (!category) {
            navigate('/');
            return;
        }

        let isCancelled = false;

        const loadBenefits = async () => {
            setIsLoadingBenefits(true);
            setBenefitsError(null);
            setBenefits([]);

            try {
                const aiBenefits = await fetchAIBenefits(userInput, category);
                if (isCancelled) return;

                const mappedBenefits: Benefit[] = aiBenefits.map((item, index) => ({
                    id: `ai-${category.toLowerCase().replace(/\s+/g, '-')}-${index + 1}`,
                    title: item.title,
                    category,
                    coverage: item.coverage,
                    description: item.description,
                    icon: categoryIconMap[category],
                    color: categoryColorMap[category],
                    features: item.features,
                }));

                setBenefits(mappedBenefits);
            } catch (error) {
                console.error('Error fetching AI benefits:', error);
                if (isCancelled) return;

                setBenefits([]);
                setBenefitsError('Could not load AI recommendations. Please try again.');
            } finally {
                if (!isCancelled) {
                    setIsLoadingBenefits(false);
                }
            }
        };

        loadBenefits();

        return () => {
            isCancelled = true;
        };
    }, [category, navigate, userInput]);

    const handleBenefitSelect = async (benefit: Benefit) => {
        setSelectedBenefit(benefit);
        setIsGenerating(true);

        try {
            // Generate action plan
            const plan = await generateActionPlan(benefit.category, benefit.title);
            setActionPlan(plan.steps);

            // Navigate to action plan screen
            setTimeout(() => {
                navigate('/action-plan');
            }, 500);
        } catch (error) {
            console.error('Error generating action plan:', error);
            setIsGenerating(false);
        }
    };

    const handleBack = () => {
        reset();
        navigate('/');
    };

    const categoryEmojis: Record<string, string> = {
        'Dental': '🦷',
        'Mental Health': '🧠',
        'Vision': '👁️',
        'OPD': '🏥',
    };

    return (
        <div className="benefits-screen">
            <div className="container">
                {/* Header */}
                <motion.div
                    className="benefits-header"
                    initial={{ opacity: 0, y: -20 }}
                    animate={{ opacity: 1, y: 0 }}
                >
                    <button onClick={handleBack} className="back-button">
                        <ArrowLeft size={20} />
                        <span>Start Over</span>
                    </button>

                    <div className="category-badge">
                        <span className="category-emoji">{categoryEmojis[category || 'OPD']}</span>
                        <span className="category-name">{category}</span>
                    </div>
                </motion.div>

                {/* User Query Display */}
                <motion.div
                    className="query-display"
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.1 }}
                >
                    <p className="query-label">Your health need:</p>
                    <p className="query-text">"{userInput}"</p>
                </motion.div>

                {/* Results Section */}
                <motion.div
                    className="results-section"
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.2 }}
                >
                    <div className="results-header">
                        <h2>
                            <CheckCircle2 size={32} className="check-icon" />
                            Recommended Benefits
                        </h2>
                        <p>We found {benefits.length} benefits that match your needs</p>
                        {benefitsError && <p className="query-label">{benefitsError}</p>}
                    </div>

                    {/* Benefits Grid */}
                    {isLoadingBenefits ? (
                        <div className="generating-content" style={{ padding: '2rem 0' }}>
                            <div className="spinner"></div>
                            <p>Finding personalized benefit recommendations...</p>
                        </div>
                    ) : (
                        <div className="benefits-grid">
                            {benefits.map((benefit, index) => (
                                <motion.div
                                    key={benefit.id}
                                    className="benefit-card"
                                    style={{ '--card-color': benefit.color } as React.CSSProperties}
                                    initial={{ opacity: 0, y: 30 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ delay: 0.3 + index * 0.1 }}
                                    whileHover={{ y: -8, scale: 1.02 }}
                                    onClick={() => handleBenefitSelect(benefit)}
                                >
                                    {/* Card Header */}
                                    <div className="card-header">
                                        <div className="card-icon">{benefit.icon}</div>
                                    </div>

                                    {/* Card Content */}
                                    <div className="card-content">
                                        <h3 className="card-title">{benefit.title}</h3>
                                        <p className="card-coverage">{benefit.coverage}</p>
                                        <p className="card-description">{benefit.description}</p>
                                    </div>

                                    {/* Features List */}
                                    <div className="card-features">
                                        {benefit.features.slice(0, 3).map((feature, idx) => (
                                            <div key={idx} className="feature-item">
                                                <CheckCircle2 size={16} />
                                                <span>{feature}</span>
                                            </div>
                                        ))}
                                    </div>

                                    {/* CTA */}
                                    <div className="card-cta">
                                        <span>View Action Plan</span>
                                        <motion.span
                                            className="cta-arrow"
                                            animate={{ x: [0, 5, 0] }}
                                            transition={{ duration: 1.5, repeat: Infinity }}
                                        >
                                            →
                                        </motion.span>
                                    </div>
                                </motion.div>
                            ))}
                        </div>
                    )}
                    {!isLoadingBenefits && benefits.length === 0 && (
                        <div className="generating-content" style={{ padding: '1rem 0 0' }}>
                            <p>No AI recommendations available right now.</p>
                        </div>
                    )}
                </motion.div>

                {/* Loading Overlay when generating */}
                {isGenerating && (
                    <motion.div
                        className="generating-overlay"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                    >
                        <div className="generating-content">
                            <div className="spinner"></div>
                            <p>Generating your personalized action plan...</p>
                        </div>
                    </motion.div>
                )}
            </div>
        </div>
    );
};

export default BenefitsScreen;
