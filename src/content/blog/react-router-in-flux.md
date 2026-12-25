---
title: "React Router in Flux"
publishDate: "2015-03-09"
image: "../../assets/blog/react-router-in-flux-cover.png"
imageAlt: "Cover route tree for React Router with a router proxy breaking the action require cycle"
tags: []
---

This is a follow up post to the [History Store in Flux](/blog/history-store-in-flux) post where I described how I created my own History store In Flux.

Using React Router for your routing and browser history is a much safer option then doing it yourself hence why I use it now in projects.

React Router is very easy to set up and use but requires a few extra steps to get it working in Flux. Most of this is a combination of code from [Dan Abramov (gaearon)](https://github.com/gaearon) and the [React Router Flux guide](https://github.com/rackt/react-router/blob/master/docs/guides/flux.md).

The reason you have to do things differently for Flux is explained well in the docs:

*Circular Dependencies in Actions*

*Often times your actions need to call transitionTo on the router, you can’t just require your router instance as a module into your actions because your routes require views which also require the actions, creating a cycle indirectly.*

*router.js -\> routes.js -\> SomeComponent.js -\> actions.js -\> router.js*

![Diagram of the require cycle router.js to routes.js to SomeComponent to actions.js and back, with a proxy exported early to break it](../../assets/blog/react-router-in-flux-cycle.png)

Therefore, as the docs point out there are 3 options. I choose the option from gaearon:

*Proxy calls to router instance and export the proxy early so action creators can require it.*

This is better (as will be shown in a minute) as the others didn’t seem as flush. Passing through the router or using a getter to get the instance of the router doesn’t seem as nice as proxying the router and then calling it like normal.

The first thing we need to do is set the router up. Here I’ve seperated the logic up so that we can hold it in different files. This just makes it a bit nice to manage.

***Note***: some of this is in ES6

```javascript title="router.js"
// routes.js
var React = require('react');
var { Route, DefaultRoute } = require('react-router');
var App = require('./components/App.react');

var routes = (
  <Route handler={App} path="/">
    <DefaultRoute handler={App} />
  </Route>
);

module.exports = routes;

// router.js
var routes = require('./routes');
var Router = require('react-router');

var router = Router.create({ routes: routes });

// app.js
var React = require('react');
var router = require('./router');

router.run(function (Handler) { 
  React.render(
    <Handler />,
    document.getElementById('app')
  );
});
```

This is great as we can now use the router in our app. However, as explained above we can’t use this in our Flux actions. For this we need to proxy router and export it before anything else (except React itself).

To do this, above our code in router.js we add this:

```javascript title="router.js"
// router.js
var router;

module.exports = { 
  makePath: function(to, params, query) {
    return router.makePath(to, params, query);
  },
  makeHref: function(to, params, query) {
    return router.makeHref(to, params, query);
  },
  transitionTo: function(to, params, query) {
    router.transitionTo(to, params, query);
  },
  replaceWith: function(to, params, query) {
    router.replaceWith(to, params, query);
  },
  goBack: function() {
    router.goBack();
  },
  run: function(render) {
    router.run(render);
  }
};
```

This is basically exporting the router functions we need before anything else so that we require this in our actions.

```javascript title="router.js"
// RouterActions.js
var AppDispatcher = require('../dispatcher/AppDispatcher');
var router = require('../router');
var RouterConstants = require('../constants/RouterConstants'); 

var RouterActions = { 
  transition: function(nextPage) {
    router.transitionTo('step', {stepUrl: nextPage});
    AppDispatcher.dispatch({ actionType: RouterConstants.UPDATE_PAGE, nextPage: nextPage });
  }
};
```

This might not be the best place to do the transition, I am still figuring out where the best place for logic like this is; like most other people.
