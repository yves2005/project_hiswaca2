const fs = require('fs');

const file = 'src/App.tsx';
let content = fs.readFileSync(file, 'utf8');

const roleBadgeStart = content.indexOf('  // Role display label');
const getStatusColorEnd = content.indexOf('  // Handle status toggle');

const roleStatusContent = content.substring(roleBadgeStart, getStatusColorEnd);

// Find the header
const headerStart = content.indexOf('      {/* 1. TOP HEADER / APP NAVIGATION */}');
const headerEnd = content.indexOf('      {/* 2. MAIN CONTAINER & TABS LAYOUT */}');

const headerContent = content.substring(headerStart, headerEnd);

// Find Navigation tabs
const navTabsStart = content.indexOf('        {/* Navigation Tabs Bar */}');
const navTabsEnd = content.indexOf('        {/* Tab contents wrapper */}');

const navTabsContent = content.substring(navTabsStart, navTabsEnd);

// Replace them in MainDashboard with component calls
content = content.replace(roleStatusContent, '');
content = content.replace(headerContent, `      {/* 1. TOP HEADER / APP NAVIGATION */}
      <TopHeader
        user={user}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        setIsSearchOpen={setIsSearchOpen}
        setShowLogoutConfirm={setShowLogoutConfirm}
        handleStatusChange={handleStatusChange}
      />\n\n`);
content = content.replace(navTabsContent, `        {/* Navigation Tabs Bar */}
        <NavigationTabs activeTab={activeTab} setActiveTab={setActiveTab} userRole={user.role} />\n\n`);

// Adjust the extracted functions to be outside MainDashboard
let externalComponents = roleStatusContent.replace(/  const getRoleBadge/g, 'const getRoleBadge').replace(/  const getStatusColor/g, 'const getStatusColor');

const topHeaderComponent = `
const TopHeader = React.memo(({ user, activeTab, setActiveTab, setIsSearchOpen, setShowLogoutConfirm, handleStatusChange }: any) => {
  return (
${headerContent.replace(/^      /gm, '    ')}
  );
});
`;

const navTabsComponent = `
const NavigationTabs = React.memo(({ activeTab, setActiveTab, userRole }: any) => {
  return (
${navTabsContent.replace(/user\.role/g, 'userRole').replace(/^        /gm, '    ')}
  );
});
`;

const insertionPoint = content.indexOf('function MainDashboard() {');
content = content.slice(0, insertionPoint) + externalComponents + topHeaderComponent + navTabsComponent + '\n' + content.slice(insertionPoint);

fs.writeFileSync(file, content);
console.log("Refactored App.tsx");
