import { useCallback, useEffect, useRef, useState } from 'react';
import { fetchCategories, fetchTools, requestRecommendations } from './api';
import { BenefitsAndAbout } from './components/BenefitsAndAbout';
import { ExploreTools } from './components/ExploreTools';
import { Footer } from './components/Footer';
import { HeroTaskSection } from './components/HeroTaskSection';
import { Navbar } from './components/Navbar';
import { RecommendationResults } from './components/RecommendationResults';
import { type GuideModalSelection, ToolGuideModal } from './components/ToolGuideModal';
import { WorkflowView } from './components/WorkflowView';
import type {
  CategoryCount,
  RecommendRequest,
  RecommendResponse,
  RecommendedTool,
  ToolSummary,
} from './types';

export default function App() {
  const taskInputRef = useRef<HTMLTextAreaElement>(null);

  // Task composer state
  const [task, setTask] = useState('');
  const [constraints, setConstraints] = useState('');
  const [preferLocal, setPreferLocal] = useState(false);
  const [noSignupOnly, setNoSignupOnly] = useState(false);

  // Recommendation state
  const [recLoading, setRecLoading] = useState(false);
  const [recError, setRecError] = useState<string | null>(null);
  const [recResult, setRecResult] = useState<RecommendResponse | null>(null);
  const [lastPayload, setLastPayload] = useState<RecommendRequest | null>(null);

  // Catalog state
  const [catalogTools, setCatalogTools] = useState<ToolSummary[]>([]);
  const [categories, setCategories] = useState<CategoryCount[]>([]);
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [catalogError, setCatalogError] = useState<string | null>(null);

  // Tool guide modal state
  const [guideSelection, setGuideSelection] = useState<GuideModalSelection>(null);

  const loadCatalog = useCallback(async () => {
    setCatalogLoading(true);
    setCatalogError(null);
    try {
      const [toolsRes, catsRes] = await Promise.all([fetchTools(), fetchCategories()]);
      setCatalogTools(toolsRes);
      setCategories(catsRes);
    } catch (error) {
      setCatalogError(
        error instanceof Error ? error.message : 'Unable to reach the AI Nova backend.',
      );
    } finally {
      setCatalogLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadCatalog();
  }, [loadCatalog]);

  const runRecommendation = useCallback(async (payload: RecommendRequest, shouldScroll = true) => {
    setLastPayload(payload);
    setRecLoading(true);
    setRecError(null);

    if (shouldScroll) {
      window.requestAnimationFrame(() => {
        document.getElementById('recommendations')?.scrollIntoView({
          behavior: 'smooth',
          block: 'start',
        });
      });
    }

    try {
      const response = await requestRecommendations(payload);
      setRecResult(response);
    } catch (error) {
      setRecResult(null);
      setRecError(
        error instanceof Error
          ? `${error.message}. Ensure the AI Nova backend is running on http://127.0.0.1:8000.`
          : 'Could not reach the AI Nova backend.',
      );
    } finally {
      setRecLoading(false);
    }
  }, []);

  const handleSelectSuggestion = useCallback(
    (suggestion: string) => {
      setTask(suggestion);
      void runRecommendation(
        {
          task: suggestion,
          constraints: constraints.trim(),
          prefer_local: preferLocal,
          no_signup_only: noSignupOnly,
        },
        true,
      );
    },
    [constraints, preferLocal, noSignupOnly, runRecommendation],
  );

  const handleResetRecommendations = useCallback(() => {
    setRecResult(null);
    setRecError(null);
    setLastPayload(null);
    taskInputRef.current?.focus();
  }, []);

  const handleOpenRecGuide = useCallback((rec: RecommendedTool) => {
    setGuideSelection({ kind: 'recommendation', data: rec });
  }, []);

  const handleOpenToolGuide = useCallback((tool: ToolSummary) => {
    setGuideSelection({ kind: 'tool', data: tool });
  }, []);

  const handleRequestPersonalizedPrompt = useCallback((tool: ToolSummary) => {
    setGuideSelection(null);
    const seedTask = `Help me use ${tool.name} for ${tool.best_for[0] ?? tool.category.toLowerCase()}`;
    setTask(seedTask);
    window.setTimeout(() => {
      document.getElementById('home')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      taskInputRef.current?.focus();
    }, 80);
  }, []);

  return (
    <div className="flex min-h-dvh flex-col bg-[var(--bg-canvas)] text-[var(--ink-primary)]">
      <Navbar />

      <main className="flex-1">
        <HeroTaskSection
          task={task}
          constraints={constraints}
          preferLocal={preferLocal}
          noSignupOnly={noSignupOnly}
          loading={recLoading}
          onTaskChange={setTask}
          onConstraintsChange={setConstraints}
          onPreferLocalChange={setPreferLocal}
          onNoSignupOnlyChange={setNoSignupOnly}
          onSubmit={(payload) => void runRecommendation(payload, true)}
          onSelectSuggestion={handleSelectSuggestion}
          inputRef={taskInputRef}
        />

        <RecommendationResults
          loading={recLoading}
          error={recError}
          result={recResult}
          onRetry={() => {
            if (lastPayload) void runRecommendation(lastPayload, false);
          }}
          onReset={handleResetRecommendations}
          onViewGuide={handleOpenRecGuide}
          onViewAlternativeGuide={handleOpenToolGuide}
        />

        <WorkflowView
          result={recResult}
          onViewGuide={handleOpenRecGuide}
          onQuickStart={handleSelectSuggestion}
        />

        <ExploreTools
          categories={categories}
          initialTools={catalogTools}
          initialLoading={catalogLoading}
          initialError={catalogError}
          onRetryInitial={() => void loadCatalog()}
          onViewGuide={handleOpenToolGuide}
        />

        <BenefitsAndAbout />
      </main>

      <Footer />

      <ToolGuideModal
        selection={guideSelection}
        onClose={() => setGuideSelection(null)}
        onRequestPersonalizedPrompt={handleRequestPersonalizedPrompt}
      />
    </div>
  );
}
