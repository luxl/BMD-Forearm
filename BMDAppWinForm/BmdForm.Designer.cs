namespace BMDAppWinForm
{
    partial class BmdForm
    {
        /// <summary>
        /// Required designer variable.
        /// </summary>
        private System.ComponentModel.IContainer components = null;

        /// <summary>
        /// Clean up any resources being used.
        /// </summary>
        /// <param name="disposing">true if managed resources should be disposed; otherwise, false.</param>
        protected override void Dispose(bool disposing)
        {
            if (disposing && (components != null))
            {
                components.Dispose();
            }
            base.Dispose(disposing);
        }

        #region Windows Form Designer generated code

        /// <summary>
        /// Required method for Designer support - do not modify
        /// the contents of this method with the code editor.
        /// </summary>
        private void InitializeComponent()
        {
            System.ComponentModel.ComponentResourceManager resources = new System.ComponentModel.ComponentResourceManager(typeof(BmdForm));
            BmdWeb = new Microsoft.Web.WebView2.WinForms.WebView2();
            ((System.ComponentModel.ISupportInitialize)BmdWeb).BeginInit();
            SuspendLayout();
            // 
            // BmdWeb
            // 
            BmdWeb.AllowExternalDrop = true;
            BmdWeb.CreationProperties = null;
            BmdWeb.DefaultBackgroundColor = Color.White;
            BmdWeb.Location = new Point(0, 0);
            BmdWeb.Margin = new Padding(3, 2, 3, 2);
            BmdWeb.Name = "BmdWeb";
            BmdWeb.Size = new Size(686, 318);
            BmdWeb.TabIndex = 0;
            BmdWeb.ZoomFactor = 1D;
            BmdWeb.Click += BmdWeb_Click;
            // 
            // BmdForm
            // 
            AutoScaleDimensions = new SizeF(6F, 12F);
            AutoScaleMode = AutoScaleMode.Font;
            ClientSize = new Size(686, 318);
            ControlBox = false;
            Controls.Add(BmdWeb);
            Font = new Font("楷体", 9F, FontStyle.Regular, GraphicsUnit.Point, 134);
            Icon = (Icon)resources.GetObject("$this.Icon");
            Margin = new Padding(3, 2, 3, 2);
            Name = "BmdForm";
            ShowIcon = false;
            ShowInTaskbar = false;
            Text = "英纳瑞骨密度仪";
            ((System.ComponentModel.ISupportInitialize)BmdWeb).EndInit();
            ResumeLayout(false);
        }

        #endregion

        private Microsoft.Web.WebView2.WinForms.WebView2 BmdWeb;
    }
}