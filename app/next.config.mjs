/** @type {import('next').NextConfig} */
const nextConfig = {
  // pdfkit and fontkit read data files next to their own code.
  serverExternalPackages: ['pdfkit', 'fontkit'],
  outputFileTracingIncludes: { '/api/quizzes/[id]/pdf': ['./assets/fonts/*.ttf'], '/api/certificate': ['./assets/fonts/*.ttf'] },
  async redirects() {
    return [
      { source: '/landing', destination: '/', permanent: false },
      { source: '/admin', destination: '/analytics', permanent: false },
      { source: '/recommendations', destination: '/courses', permanent: false },
    ];
  },
};

export default nextConfig;
