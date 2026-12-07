let opening;
const databaseName = "yunjian-study";
const storeName = "paper-content";

function connect() {
  if (!opening) {
    opening = new Promise((resolve, reject) => {
      const request = indexedDB.open(databaseName, 1);
      request.onupgradeneeded = () => {
        if (!request.result.objectStoreNames.contains(storeName)) request.result.createObjectStore(storeName, { keyPath: "id" });
      };
      request.onsuccess = () => {
        const database = request.result;
        database.onversionchange = () => { database.close(); opening = null; };
        resolve(database);
      };
      request.onerror = () => reject(request.error);
      request.onblocked = () => reject(new Error("Paper store is blocked"));
    }).catch(error => { opening = null; throw error; });
  }
  return opening;
}

async function transact(mode, operation) {
  const database = await connect();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(storeName, mode);
    const request = operation(transaction.objectStore(storeName));
    transaction.oncomplete = () => resolve(request.result);
    transaction.onabort = () => reject(transaction.error || request.error || new Error("Paper store transaction aborted"));
  });
}

export function storePaper(paper) {
  return transact("readwrite", store => store.put(paper));
}

export function retrievePaper(id) {
  return transact("readonly", store => store.get(id));
}

export function removePaper(id) {
  return transact("readwrite", store => store.delete(id));
}
