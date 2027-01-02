// Same rules in the browser and on the server. Never truncate a password.
function passwordChecks(value) {
  const length = Array.from(value).length;
  return [
    [length >= 8 && length <= 64, '8–64 characters'],
    [/[A-Z]/.test(value), 'One uppercase letter'],
    [/[a-z]/.test(value), 'One lowercase letter'],
    [/[0-9]/.test(value), 'One number'],
    [/[!-/:-@\x5b-\x60{-~]/.test(value), 'One symbol, e.g. ! @ #'],
    [new TextEncoder().encode(value).length <= 72, 'Maximum 72 bytes for multibyte text']
  ];
}
if (typeof module !== 'undefined') module.exports = passwordChecks;
