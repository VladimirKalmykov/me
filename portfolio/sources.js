// Shared colours for the three light sources.
// This module has no drawing loop. Full scenes load their renderer on demand.
const Sources=(()=>{
  'use strict';
  const names=['development','design','media'];
  function palette(){
    const css=getComputedStyle(document.documentElement);
    return names.map(key=>css.getPropertyValue('--source-'+key).trim());
  }
  return {palette};
})();
