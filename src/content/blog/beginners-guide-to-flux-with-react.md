---
title: "Beginners guide to Flux with React"
publishDate: "2015-02-19"
image: "../../assets/blog/beginners-guide-to-flux-with-react-cover.png"
imageAlt: "Cover diagram of the Flux data flow: Action to Dispatcher to Store to View and back to Action"
tags: []
---

I’ve recently started learning React and now Flux. I thought I would make a simple post about explaining how Flux works. For this I will use the Flux Todo list app Facebook have on their website, but try to explain the Flux flow of data.

## The Flux flow

The best way to describe the flow of Flux is this diagram:

![Diagram of flux flow](../../assets/blog/beginners-guide-to-flux-with-react-1.webp)

There are other, more complicated diagrams, such as that on the [Github page](https://github.com/facebook/flux). But for now the above is all we need to worry about.

## What is a…

Firstly, a little one description about what each ‘component’ does:

**Action**: Sends ‘actions’ to the dispatcher\
**Dispatcher**: Dispatches actions to the stores\
**Store**: Stores data, catches actions and updates data accordingly\
**View**: Renders data, and creates actions

## How it works

In the Todo app there are no actions to set the app up as all data is kept locally. If there was a database of Todo’s elsewhere then we would have an action to connect to the server and retrieve the Todos and then dispatch the information for the TodoStore to deal with.

**TodoStore** holds a private todos object which will be used to store the todos locally in the app.

```javascript title="router.js"
var _todos = {};
```

This is important as this means we have to use an action to update/delete a todo. But we can access the todos via the public api of TodoStore:

```javascript title="router.js"
var TodoStore = assign(
  {}, 
  EventEmitter.prototype, {
    getAll: function() {
      return _todos;
    },
  }
);
```

The **TodoApp.react** component/view gets the todos via the **getInitialState()** function that is part of React.

*getInitialState() executes exactly once during the lifecycle of the component and sets up the initial state of the component.*

```javascript title="router.js"
function getTodoState() { 
  return { 
    allTodos: TodoStore.getAll(),
    areAllComplete: TodoStore.areAllComplete()
  };
}

var TodoApp = React.createClass({ 
  getInitialState: function() {
    return getTodoState();
  }

  ...
});
```

This calls the **TodoStore.getAll()** function that was mentioned above which saves the Todos into the **state** of the TodoApp component.

This is then rendered into the page by React:

```javascript title="router.js"
render: function() {
  return (
    <div>
      <Header />
      <MainSection allTodos={this.state.allTodos} areAllComplete={this.state.areAllComplete} />
      <Footer allTodos={this.state.allTodos} />
    </div>
  );
},
```

When you first load up the app you will see no Todos. This is because the todos are only local and so it has no been populated yet.

To populate the Todo we use an **Action**. In the case of this app it will be caused by the **onSave** function which is passed to the **TodoTextInput** component. Which then calls this parent function with the value that the user types in on the **onBlur** method.

```javascript title="router.js"
var Header = React.createClass({
  render: function() {
    return (
      <TodoTextInput id="new-todo" placeholder="What needs to be done?" onSave={this._onSave} />
    );
  },
  
  _onSave: function(text) {
    if (text.trim()) { 
      TodoActions.create(text);
    }
  }
});
```

This then calls an **action**, defined here in **TodoActions**. An action is a method that sends an **actionType** through the dispatcher that the stores can listen to, and which can also pass information.

TodoActions is an object of functions which can be called when you have included the file. As seen before, our **onSave** method calls the **TodoActions.create(text)** method.

```javascript title="router.js"
var TodoActions = {
  create: function(text) {
    AppDispatcher.dispatch({ actionType: TodoConstants.TODO_CREATE, text: text });
  }
}
```

What this does it calls the **dispatch** method of the **AppDispatcher** (which we don’t really need to worry about as we are using Facebook’s own open source one). We pass an actionType, in this case we pass an Enum constant (done by the [KeyMirror](https://github.com/STRML/keyMirror) Node package) to describe the actionType. The actionType we send is **TODO\_CREATE**, which we use to notify that we want to create a new todo. And we also pass throught the text of the new Todo.

In our **TodoStore** we then register a callback to the AppDispatcher. If you are interested in how this works then I found this [source code](https://github.com/facebookarchive/flux/tree/main/examples/flux-todomvc) to be helpful.

```javascript title="router.js"
AppDispatcher.register(function(action) {
  var text;
  switch(action.actionType) {
    case TodoConstants.TODO_CREATE: 
      text = action.text.trim();

      if (text !== '') {
        create(text);
      }
      
      TodoStore.emitChange();
      break;
  }
});
```

The callback we pass in also takes a parameter, **action**, which we use in a switch statement (in this case). The switch statement evaluates the actionType of the action passed into it. Then, depending on the actionType (which we check using the Enum constant we send in the action itself) we decide what to do with the action and the data we’re sent (if any).

In this case we catch the TODO\_CREATE action, do some manipulation on the text (that we access via action.text (a property of action)). Then it will call the private create method passing in text, which will update the list of todos (held in the TodoStore).

The last line is quite important:

```javascript title="router.js"
TodoStore.emitChange();
```

This calls this method in the TodoStore:

```javascript title="router.js"
emitChange: function() { this.emit(CHANGE_EVENT); }
```

This uses Nodes EventEmitter to emit the **CHANGE\_EVENT** to any component that is listening to it. In our TodoApp component we do this by adding a change listener when the component mounts.

```javascript title="router.js"
componentDidMount: function() { TodoStore.addChangeListener(this._onChange); }
```

TodoStore adds as a listener on the server. More information can be seen on the event emitter [API docs](https://nodejs.org/api/events.html).

```javascript title="router.js"
addChangeListener: function(callback) { this.on(CHANGE_EVENT, callback); }
```

The change listener we add through TodoApp adds the callback of this.\_onChange:

```javascript title="router.js"
_onChange: function() { this.setState(getTodoState()); }
```

This simply calls the setState method which we saw above which updates the state of the page and causes React to re-render the page if the data/state is different.
