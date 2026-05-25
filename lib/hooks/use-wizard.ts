import { useState, useCallback } from 'react';

export function useWizard() {
  const [showWizard, setShowWizard] = useState(false);
  const [wizardMode, setWizardMode] = useState<'first-run' | 'settings'>('first-run');

  const checkFirstRun = useCallback(() => {
    try {
      const configsRaw = localStorage.getItem('llm_configs');
      const configs = configsRaw ? JSON.parse(configsRaw) : [];
      if (!configs.length) {
        setWizardMode('first-run');
        setShowWizard(true);
      }
    } catch {
      setWizardMode('first-run');
      setShowWizard(true);
    }
  }, []);

  return {
    showWizard,
    setShowWizard,
    wizardMode,
    setWizardMode,
    checkFirstRun,
  };
}
