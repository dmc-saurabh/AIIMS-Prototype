/* Start the console. Pages of the thesis module are tagged so the sidebar follows them. */
['enrol', 'dashboard', 'myreviews', 'mystudents', 'theses', 'thesis', 'review', 'committees', 'presentations', 'approvals', 'progress', 'hardcopies', 'certificates', 'master', 'reports'].forEach(k => { if (A.pages[k]) A.pages[k].mod ||= 1; });
/* Boot the staff console */
(function (A) {
  'use strict';
  A.load();
  A.render();
})(window.A);
