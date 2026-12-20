using System;
using System.Windows.Forms;
using System.Drawing;
using System.IO;
class OrbitKey {
 [STAThread] static void Main(string[] args){
  bool pt=args.Length>0 && args[0]=="pt-BR";
  Application.EnableVisualStyles();
  using(var win=new Form { Text=pt?"Orbit Live  |  Chave da API da OpenAI":"Orbit Live  |  OpenAI API key", ClientSize=new Size(480,176), FormBorderStyle=FormBorderStyle.FixedDialog, MaximizeBox=false,MinimizeBox=false,StartPosition=FormStartPosition.CenterScreen, Font=new Font("Segoe UI",10),BackColor=Color.FromArgb(22,26,36),ForeColor=Color.White,TopMost=true }){
   var hint=new Label{Left=20,Top=14,Width=440,Height=54,Text=pt?"Digite a chave do projeto da OpenAI. O Windows protege a chave para este usuário. Nunca cole a chave na conversa.":"Enter your OpenAI project key. Windows protects it for this user. Never paste it into the conversation."};
   var input=new TextBox{Left=20,Top=71,Width=440,UseSystemPasswordChar=true,MaxLength=1024};
   var save=new Button{Text=pt?"Salvar chave":"Save key",Top=119,Left=341,Width=119,Height=35,DialogResult=DialogResult.OK,BackColor=Color.FromArgb(143,243,210),ForeColor=Color.Black,FlatStyle=FlatStyle.Flat};
   var cancel=new Button{Text=pt?"Cancelar":"Cancel",Top=119,Left=223,Width=106,Height=35,DialogResult=DialogResult.Cancel,FlatStyle=FlatStyle.Flat};
   win.Controls.AddRange(new Control[]{hint,input,cancel,save});win.AcceptButton=save;win.CancelButton=cancel;
   if(win.ShowDialog()==DialogResult.OK){
    using(var output=new StreamWriter(Console.OpenStandardOutput()))output.Write(input.Text.Trim());
   }
   input.Clear();
  }
 }
}
