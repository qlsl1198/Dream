// iOS passes through inactive for both background transitions and temporary interruptions.
export function createResumeDetector() {
  let leftApp = false;
  return (state: string) => {
    if (state === 'background') leftApp = true;
    if (state !== 'active' || !leftApp) return false;
    leftApp = false;
    return true;
  };
}
