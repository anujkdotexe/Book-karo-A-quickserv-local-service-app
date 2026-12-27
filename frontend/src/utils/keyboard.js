// Lets Enter and Space activate an element that has role="button"
export const activateOnKey = (e) => {
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault();
    e.currentTarget.click();
  }
};
