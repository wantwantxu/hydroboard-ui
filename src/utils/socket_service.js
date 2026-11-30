import { getToken } from '@/utils/token'

export default class SocketService {


    config = {
      url:''
    }

    constructor(ops){
      Object.assign(this.config, ops)

      this.connect()
    }

    ws = null

    callBackMapping = {}

    lockReconnect = false

    reconnectCount = 0

    reconnectTimer = null

    closed = false

    that = this


    heartCheck = {
      timeout: 30000,
      timeoutObj: null,
      serverTimeoutObj: null,
      reset: function(){
          clearTimeout(this.timeoutObj);
          clearTimeout(this.serverTimeoutObj);
          return this;
      },
      start: function(WS){
          var self = this;
          this.timeoutObj = setTimeout(function(){

              WS.send("ping");
              console.log("ping!")
              self.serverTimeoutObj = setTimeout(function(){
                WS.close();
              }, self.timeout)
          }, this.timeout)
      }
    }

    reconnect() {
      if (this.closed) return;
      this.reconnectCount++
      if(this.lockReconnect) return;
      this.lockReconnect = true;
      this.reconnectTimer = setTimeout(()=> {
          this.reconnectTimer = null;
          this.connect();
          this.lockReconnect = false;
      }, 60000)
    }
    connect() {
      const self = this;
      if (this.closed) return;
      if (!window.WebSocket) {
        return alert('您的浏览器不支持websocket!')
      }
      const token = getToken()
      if (!token) return
      const separator = this.config.url.includes('?') ? '&' : '?'
      this.ws = new WebSocket(this.config.url + separator + 'token=' + encodeURIComponent(token))
      this.ws.onopen = () => {
        console.log('连接服务端成功')
        this.heartCheck.reset().start(this.ws);
      }
      this.ws.onclose = () => {
        console.log('连接服务端失败')
        self.reconnect()
      }
      this.ws.onmessage = (msg) => {
        console.log('从服务端获取到的数据' + msg.data)
        this.heartCheck.reset().start(this.ws);
        const recvData = JSON.parse(msg.data)
        if (!recvData.ping) {
          const socketType = 'productivity'
          if (this.callBackMapping[socketType]) {
            this.callBackMapping[socketType].call(this, recvData)
          }
        }
      }
    }

    registerCallBack(socketType, callBack) {
      this.callBackMapping[socketType] = callBack
    }

    unRegisterCallBack(socketType) {
      this.callBackMapping[socketType] = null
    }

    close() {
      this.closed = true
      clearTimeout(this.reconnectTimer)
      this.reconnectTimer = null
      this.heartCheck.reset()
      if (this.ws) {
        this.ws.onopen = null
        this.ws.onclose = null
        this.ws.onmessage = null
        this.ws.onerror = null
        this.ws.close()
        this.ws = null
      }
    }

}
