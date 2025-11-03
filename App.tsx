import React from 'react';
import ChatInterface from './components/ChatInterface';

// Custom CSS for scrollbar (Tailwind does not directly style scrollbars consistently across browsers)
const customScrollbarStyles = `
  .custom-scrollbar::-webkit-scrollbar {
    width: 8px;
  }
  .custom-scrollbar::-webkit-scrollbar-track {
    background: #f1f1f1;
    border-radius: 10px;
  }
  .custom-scrollbar::-webkit-scrollbar-thumb {
    background: #a78bfa; /* purple-400 */
    border-radius: 10px;
  }
  .custom-scrollbar::-webkit-scrollbar-thumb:hover {
    background: #8b5cf6; /* purple-500 */
  }
  .custom-scrollbar {
    scrollbar-width: thin; /* Firefox */
    scrollbar-color: #a78bfa #f1f1f1; /* Firefox */
  }

  /* Custom styling for paragraph spacing and list formatting in AI agent messages */
  .bg-gray-100 .prose p { /* Updated selector from bg-gray-200 to bg-gray-100 */
    margin-bottom: 1.2em !important; /* Slightly adjust paragraph spacing */
  }

  /* Add more prominent spacing around h2 elements within AI messages */
  .bg-gray-100 .prose h2 { /* Updated selector from bg-gray-200 to bg-gray-100 */
    margin-top: 2.5em !important; /* More space above new section headings */
    margin-bottom: 0.8em !important; /* Space between heading and its content */
  }

  /* Ensure lists also have good spacing and clear indentation */
  .bg-gray-100 .prose ul, /* Updated selector from bg-gray-200 to bg-gray-100 */
  .bg-gray-100 .prose ol { /* Updated selector from bg-gray-200 to bg-gray-100 */
    margin-top: 0.8em !important;
    margin-bottom: 0.8em !important;
    padding-left: 1.8em !important; /* Increase indentation for lists */
    list-style-position: outside !important; /* Ensure bullets/numbers are outside the text block */
  }
  .bg-gray-100 .prose li { /* Updated selector from bg-gray-200 to bg-gray-100 */
    margin-bottom: 0.4em !important; /* Space between list items */
  }

  /* Animation for new messages */
  @keyframes fade-in-slide-up {
    from {
      opacity: 0;
      transform: translateY(10px);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }

  .fade-in-slide-up {
    animation: fade-in-slide-up 0.4s ease-out forwards;
  }
`;

const App: React.FC = () => {
  return (
    <>
      <style>{customScrollbarStyles}</style>
      <ChatInterface />
    </>
  );
};

export default App;