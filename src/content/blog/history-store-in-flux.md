---
title: "History Store In Flux"
publishDate: "2015-02-27"
image: "../../assets/blog/history-store-in-flux-cover.png"
imageAlt: "Cover schematic of browser history entries driven by pushState in the Flux history store"
tags: []
---

***UPDATE***: *There will be a follow up post to explain how to use React Router with Flux which is a much better and production safe option.*

While using Flux to spike an application for work we needed to have push state/history.

While there is [React Router](https://github.com/rackt/react-router) which can do this for you (with a bit of tinkering for Flux); I decided to try and do it myself in a Flux way, using Actions and Stores. It works quite well and other stores can listen out for the history store dispatch token. Meaning that if another store needs to utilise the current state then we know it will be the latest state.

My implementation at the time of writing it is rather basic but for the purpose of the spike it was more than enough.

Our HistoryStore will use **window.history.pushState** to implement our ‘history’ and at the time of writing this, the logic was held in the Store. If I was re-writing this now I would probably put the pushState logic into the Action as the Store should not worry about this: only the data it holds.

## The Store

```javascript title="router.js"
var HistoryConstants = require('../constants/HistoryConstants'),
defaultPage = '/',
_currentPage = defaultPage;
```

defaultPage we set to be what the first route we expect will be. This is a bit nasty as this could depend on certain factors, but we would fire off an action to update the current page in these cases.

\_currentPage is a private variable we will use to store what page we are in the app. This can then be queried in the public API below if we need it in any component functions/stores etc.

```javascript title="router.js"
function updateHistory(page) {
  _currentPage = page;
  window.history.pushState({ page: _currentPage }, 'test', 'index.html#/' + page);
}

function updatePage(page) { _currentPage = page; }
```

These private functions we will use to update the current page variable, so these are our setters.

The reason we have two is one will update the history (pushState) but one will only update the current page. This is needed as if a user navigates to a URL or enters the flow at a different point via a bookmark for example, then we need to update the current page but not the history.

These could probably be merged into one function but I just wanted to keep it mice and verbose what each method does.

```javascript title="router.js"
window.onpopstate = function(event) {
  if (event.state) {
    _currentPage = event.state.page;
  } else {
    _currentPage = defaultPage;
  } 

  HistoryStore.emitChange(); 
}
```

This function is a hook onto the window.onpopstate function which looks after the user going back. If this happens we also want to update the page. Moreover, as this is caught by the window we have to fire the an emitChange so that the stores listening for history can update themselves accordingly.

```javascript title="router.js"
var HistoryStore = assign(
  {}, 
  EventEmitter.prototype, {
    getPage: function() {
      return _currentPage;
    },
  }
);
```

Then we have our getter which simply returns the current page.

```javascript title="router.js"
HistoryStore.dispatchToken = AppDispatcher.register(function (action) {
  switch(action.actionType) {
    case HistoryConstants.UPDATE_HISTORY:
      updateHistory(action.page);
      HistoryStore.emitChange();
      break;
    case HistoryConstants.UPDATE_PAGE:
      updatePage(action.page);
      HistoryStore.emitChange();
      break;
    default:
      return true;
  }
});
```

Our AppDispatcher.register function looks out for UPDATE\_HISTORY and UPDATE\_PAGE actionTypes and calls the functions above depending on the action and then emits a change event.

```javascript title="router.js"
module.exports = HistoryStore;
```

And finally export it!

## The Actions

```javascript title="router.js"
var HistoryConstants = require('../constants/HistoryConstants');

var HistoryActions = {
  updateHistory: function(page) {
    AppDispatcher.dispatch({ actionType: HistoryConstants.UPDATE_HISTORY, page: page });
  },
  updatePage: function(page) {
    AppDispatcher.dispatch({ actionType: HistoryConstants.UPDATE_PAGE, page: page });
  }
}; 

module.exports = HistoryActions;
```

## Other Stores

Then in our store that we need to access the current page state we can wait for the HistoryStore to have updated the current page:

```javascript title="router.js"
AppDispatcher.waitFor([ HistoryStore.dispatchToken ]);
```

## How To Call It

```javascript title="router.js"
handleClick: function() { var nextUrl = StepStore.getNextUrl(); HistoryActions.updateHistory(nextUrl); }
```

The history is updated in something like a click handler for a link. In the app that I was building we don’t put the URL on the item the user will click on as we need to work out the next step based on some logic. This is quicker to do for the item the user has clicked on, not all of them on render. Therefore in this function we work out the next step url then call the updateHistory action.
