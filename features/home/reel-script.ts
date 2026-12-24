// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

/** The day the opening was last seen, on this device. */
export const REEL_KEY = "yatra-reel";

/**
 * Runs in <head>, before the first paint, so the homepage never flashes first.
 * Only on the homepage, once a day, and not for reduced motion or data saver.
 */
export const REEL_SCRIPT = `try{if(location.pathname==="/"&&!location.hash&&localStorage.getItem("${REEL_KEY}")!==new Date().toDateString()&&!matchMedia("(prefers-reduced-motion: reduce)").matches&&!(navigator.connection&&navigator.connection.saveData))document.documentElement.dataset.reel="wait"}catch(e){}`;
