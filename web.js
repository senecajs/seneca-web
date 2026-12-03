'use strict'

const LogAdapter = require('./lib/adapters/log')
var Mapper = require('./lib/mapper')
var _ = require('lodash')

var opts = {
  routes: null,
  context: null,
  adapter: LogAdapter,
  auth: null,
  options: {
    parseBody: true,
  },
}

var locals = {
  context: null,
  adapter: null,
  options: null,
}

module.exports = function web(options) {
  var seneca = this
  var extend = seneca.util.deep

  // Avoid deep merging context and auth,
  // they aren't stringify friendly
  opts = extend(opts, _.omit(options, ['context', 'auth']))
  opts.context = options.context || null
  opts.auth = options.auth || null
  if (options.middleware) {
    opts.options.middleware = options.middleware
  }

  // Adapters send a message for every web request using the Seneca
  // instance they are called with. Messages sent through a plugin
  // delegate, or through the delegate of the plugin init action, carry
  // fatal$:true, which would make any action error during a web request
  // fatal. A delegate of the root instance does not, so the adapter is
  // always called with this one. It has no fixed arguments: a fixed
  // plugin$ would replace the plugin context of the route actions, which
  // would then lose their own error message templates.
  var web_seneca = seneca.root.delegate()

  // The route plan is an object or an array, and Seneca 4 matches only
  // strings, numbers and booleans against a pattern, so routes cannot be
  // part of the pattern: role:web maps the routes the message carries.
  seneca.add('role:web', function (msg, done) {
    if (null == msg.routes) {
      return done(new Error('Provide routes to map'))
    }
    mapRoutes.call(web_seneca, msg, done)
  })

  // Has more properties than role:web, so it handles every set:server
  // message, also one that carries routes: it stores the server and maps
  // the routes.
  seneca.add('role:web,set:server', function (msg, done) {
    setServer.call(web_seneca, msg, done)
  })

  seneca.add('init:web', function (msg, done) {
    init.call(web_seneca, msg, done)
  })

  // exported functions, they can be called
  // via seneca.export('web/key').
  var exported = {
    setServer: setServer.bind(web_seneca),
    mapRoutes: mapRoutes.bind(web_seneca),
    context: () => {
      return locals.context
    },
  }

  return {
    name: 'web',
    exportmap: exported,
  }
}

// Creates a route-map and passes it to a given adapter. The msg can
// optionally contain a custom adapter or context for once off routing.
function mapRoutes(msg, done) {
  var seneca = this
  var adapter = msg.adapter || locals.adapter
  var context = msg.context || locals.context
  var options = msg.options || locals.options
  var routes = Mapper(msg.routes)
  var auth = msg.auth || locals.auth

  // Call the adaptor with the mapped routes, context to apply them to
  // and instance of seneca and the provided consumer callback.
  adapter.call(seneca, options, context, auth, routes, done)
}

// Sets the 'default' server context. Any call to mapRoutes will use this server
// as it's context if none is provided. This is the server returned by getServer.
function setServer(msg, done) {
  var seneca = this
  var context = msg.context || locals.context
  var adapter = msg.adapter || locals.adapter
  var options = msg.options || locals.options
  var auth = msg.auth || locals.auth
  var routes = msg.routes

  // If the adapter is a string, we look up the
  // adapters collection in opts.adapters.
  if (!_.isFunction(adapter)) {
    return done(new Error('Provide a function as adapter'))
  }

  // either replaced or the same. Regardless
  // this sets what is called by mapRoutes.
  locals = {
    context: context,
    adapter: adapter,
    auth: auth,
    options: options,
  }

  // If we have routes in the msg map them and
  // let the matter handle the callback
  if (routes) {
    mapRoutes.call(seneca, { routes: routes }, done)
  } else {
    // no routes to process, let the
    // caller know everything went ok.
    done(null, { ok: true })
  }
}

// This is called as soon as the plugin is loaded (when it
// returns). Any routes or customisations passed via options
// will be processed now via a call to setServer.
function init(msg, done) {
  var config = {
    context: opts.context,
    adapter: opts.adapter,
    routes: opts.routes,
    auth: opts.auth,
    options: opts.options,
  }

  setServer.call(this, config, done)
}
