---
title: "Isomorphic React with Node/Express"
publishDate: "2015-05-15"
image: "../../assets/blog/isomorphic-react-with-nodeexpress-cover.png"
imageAlt: "Cover schematic of React rendered on Node/Express, sent as HTML, then hydrated in the browser"
tags: []
---

Lately I have finally got round to make an isomorphic React app. Meaning that the app is initially rendered on the server and then passed to the client as html which is rendered and then React takes over.

![Diagram of an isomorphic React request: Express handles the request, React renders to an HTML string, the browser paints it and React hydrates the markup](../../assets/blog/isomorphic-react-with-nodeexpress-flow.png)

At the simplest level setting up React isomorphically is very easy.

First we need our React component:

```js
// App.react.js 

import React from 'react'; 

class App extends React.Component { 
  render() { 
    return ( 
      <p>Hello, World</p>
    )
  }
}

export default App;
```

For our client side rendering the React.render statement isn’t touched. However we need to tell our server to spit out the React component when we hit the app.

To do this we need to set up an index file in a template language of your choice. I chose Jade for no reason specifically.

```js
<!DOCTYPE html>
  <html>
    <head>
      <title>Hello world Isomorphic body</title>
    </head>
  <body>
    <section id="app"></section>
  </body>
  <script src="dist/bundle.js"></script>
</html>
```

You will notice that in our section with id app we have a html variable. This is what we are going to pass our rendered React component to from Node.

Now onto the server, we need to set up a few things first:

```js
require('babel/register');
const express = require('express');

const app = express();
const path = require('path');
var React = require('react');

app.set('view engine', 'jade');
app.set('views', path.join(__dirname, 'templates'));
app.use('/dist', express.static(path.join(__dirname, 'dist')));
```

- Babel is used for ES6 to ES5 transpiling
- Set up our Express app
- Import React
- Set our view engine to Jade
- Tell Express where to find our Index file
- Then tell Express where to find our bundle file

Now we can send our rendered component down!

```js
var App = React.createFactory(require('./App.react'));

app.get('/', function(req, res) {
  var markup = React.renderToString(App());
  res.render('index', { html: markup });
});
```

First we import our App component and then use the React helper to render it to a string.

Next we pass it to the index file that we made earlier which will print it out.

And then serve the express app.

```js
...

app.listen(3000)
```

Nice!
