// Metadata lives only in ../index.json. Shared by the standalone gallery and Studio check.
(function(root){
  function validateDesignCatalog(index) {
    const categories=index.categories;
    if(!Array.isArray(categories)||!categories.length||new Set(categories).size!==categories.length||categories.some(c=>typeof c!=='string'||!/^[A-Za-z][A-Za-z ]{0,47}$/.test(c)))throw Error('index.json: categories must be unique English category names.');
    for(const [key,item] of Object.entries(index.components||{})) {
      if(!categories.includes(item.category))throw Error(`index.json: component ${key} needs a category from categories.`);
    }
    if(!index.galleryReferences||typeof index.galleryReferences!=='object')throw Error('index.json: galleryReferences is required.');
    for(const [key,item] of Object.entries(index.galleryReferences)) {
      if(!/^[a-z0-9-]+$/.test(key)||key in index.components||typeof item.title!=='string')throw Error(`index.json: invalid gallery reference ${key}.`);
      if('component' in item) {
        if(!(item.component in index.components)||'category' in item)throw Error(`index.json: gallery reference ${key} needs one valid component, without category.`);
      } else if(!categories.includes(item.category))throw Error(`index.json: gallery reference ${key} needs a registered category.`);
    }
    return index;
  }
  root.validateDesignCatalog=validateDesignCatalog;
})(globalThis);
